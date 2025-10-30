import * as XLSX from 'xlsx';
import { User, Assessment, AssessmentQuestion } from '../schemas';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as fs from 'fs';
import path from 'path';
import { AppLogger } from '../../logger/logger.service';
import { UserAssessment } from '../schemas/user-assessment.schema';
import { UserAssessmentResponse } from '../schemas/user-assessment-response.schema';
import moment from 'moment';

export class MigrationService {
  /**
   * Parse users from uploaded Excel buffer.
  */
  constructor(
     @InjectModel(User.name) private readonly userModel: Model<User>,
     @InjectModel(Assessment.name) private readonly assessmentModel: Model<User>,
     @InjectModel(AssessmentQuestion.name) private readonly assessmentQuestionModel: Model<User>,
     @InjectModel(UserAssessment.name) private readonly userAssessmentModel: Model<UserAssessment>,
     @InjectModel(UserAssessmentResponse.name) private readonly userAssessmentResponseModel: Model<UserAssessmentResponse>,
     private readonly logger: AppLogger
  ) {}

  //Function to get the user details & return the non existing unique user data 
 async parseUsersFromExcel( data: any) {
    const { role, password, companyId, createdBy, userType } = data;
    const filePath = path.join(
          process.cwd(),
          'libs',
          'common',
          'src',
          'db',
          'migration',
          'dumpFile.xlsx'
        );
      const buffer = fs.readFileSync(filePath);
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const raw = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      const json = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: '' });
      if(!json.length){
         this.logger.error("unable to fetch data form sheet");
      }
        // Unique sets
      const seenEmails = new Set<string>();
      const uniqueEmails = new Set<string>();

    const rawUsers: any[] = [];

    for (const row of json) {
      const name = (row['Name'] ?? '').toString().trim();
      const email = (row['User Email'] ?? '').toString().trim().toLowerCase();
      if (!email || seenEmails.has(email)) {
        continue;
      }

      seenEmails.add(email);
      uniqueEmails.add(email);

      const [firstName, ...lastNameArr] = name.split(' ');
      const lastName = lastNameArr.join(' ');
      rawUsers.push({
        firstName,
        lastName,
        email,
        password,
        roles: [role?._id],
        userType,
        companyId:new Types.ObjectId(companyId),
        isActive: true,
        isEmailVerified: true,
        createdBy: new Types.ObjectId(createdBy),
        isMigratedUser: true,
      });
    }

    // Find already existing emails in DB
   const existing = await this.userModel
    .find({ email: { $in: Array.from(uniqueEmails) } })
    .select({ email: 1, _id: 0 })
    .lean();
    
    const existingEmails = new Set<string>(
      existing.map((u) => u.email?.toLowerCase()),
    );

    // Filter out any users that already exist
    const newUsers = rawUsers.filter((user) => !existingEmails.has(user.email));

    return newUsers;
  }

  /**
   * Parse question answers from local Excel file for a specific user.
   */
  async parseQuestionAnswersFromExcel(data: any) {
    const { emailUserIdMap, startCol = "JU", endCol = "PD" } = data; // emailUserIdMap: Record<string, userId>
    const emails = Object.keys(emailUserIdMap);
 
    // Get the assessment and questions
    const assessmentDetail = await this.assessmentModel.findOne({ 'title.en': "Happy Whole Human® Holistic Wellness Self-Assessment", isDeleted: false });
    if (!assessmentDetail) {
       this.logger.error("assessment not found");
      return null;
    }
    const questionList = await this.assessmentQuestionModel.find({ assessmentId: assessmentDetail?._id, isDeleted: false });
    if (!questionList.length) {
       this.logger.error("No questions found");
      return null;
    }
    // Read Excel
    const filePath = path.join(
      process.cwd(),
      'libs',
      'common',
      'src',
      'db',
      'migration',
      'dumpFile.xlsx',
    );
    const buffer = fs.readFileSync(filePath);
    const workbook = XLSX.read(buffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    const json = XLSX.utils.sheet_to_json<Record<string, any>>(worksheet, { defval: '' });
    if (!json.length) {
       this.logger.error("unable to fetch data from sheet");
      return null;
    }

    // Filter rows by emails
    const emailSet = new Set(emails.map((e: string) => e.toLowerCase()));
    const matchingRows = json.filter(row => emailSet.has((row['User Email'] ?? '').toString().trim().toLowerCase()));
    if (!matchingRows.length) {
       this.logger.error("No matching rows for provided emails");
      return null;
    }

    // For each row, create UserAssessment entry
    // Track attempt number per user
    const userAttemptMap = new Map<string, number>();
    for (const row of matchingRows) {
      const email = (row['User Email'] ?? '').toString().trim().toLowerCase();
      const userId = emailUserIdMap[email];
      if (!userId) {
        this.logger.warn(`UserId not found for email: ${email}`);
        continue;
      }
      // Set attemptNumber based on how many times we've seen this user in this import
      const prevAttempt = userAttemptMap.get(email) || 0;
      const attemptNumber = prevAttempt + 1;
      userAttemptMap.set(email, attemptNumber);
      // Create UserAssessment
      const completedAt = moment.utc(row['Completed'], 'DD-MMM-YYYY').toDate();
      const userAssessment = await this.userAssessmentModel.create({
        userId: userId,
        assessmentId: assessmentDetail._id,
        attemptNumber,
        status: 'completed',
        createdAt: completedAt,
        startedAt: completedAt,
        completedAt: completedAt,
        isActive: true,
        isDeleted: false,
        isMigrated: true,
      });
      this.logger.log(`Created UserAssessment for ${email} (attempt ${attemptNumber})`);
      // --- UserAssessmentResponse logic ---
      // Get the true header row from the worksheet
      const headerRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      const worksheetHeaders: string[] = headerRows[0] as string[];
      const startIdx = this.columnLetterToIndex(startCol);
      const endIdx = this.columnLetterToIndex(endCol);
      // Build a map of question text to all its occurrences in questionList
      const questionOccurrences: Record<string, any[]> = {};
      questionList.forEach(q => {
        let text = q.question?.en?.trim();
        if (!text) return;
        // Prefix with '*' if isReverseScoring is true to match Excel
        if (q.isReverseScoring) {
          text = `* ${text}`;
        }
        if (!questionOccurrences[text]) questionOccurrences[text] = [];
        questionOccurrences[text].push(q);
      });

      // --- Mismatch detection ---
      // 1. Find DB questions not matched to any Excel header
      const dbQuestions = Object.keys(questionOccurrences);
      const excelHeaders = worksheetHeaders.slice(startIdx, endIdx + 1).map(h => h?.trim()).filter(Boolean);
      const unmatchedDbQuestions = dbQuestions.filter(q => !excelHeaders.includes(q));
      if (unmatchedDbQuestions.length) {
        this.logger.warn(`Questions in DB not matched to any Excel header (count: ${unmatchedDbQuestions.length}):`);
        unmatchedDbQuestions.forEach(q => this.logger.warn(`DB question not matched: ${q}`));
      }
      // 2. Find Excel headers not matched to any DB question
      const unmatchedExcelHeaders = excelHeaders.filter(h => !dbQuestions.includes(h));
      if (unmatchedExcelHeaders.length) {
        this.logger.warn(`Excel headers not matched to any DB question (count: ${unmatchedExcelHeaders.length}):`);
        unmatchedExcelHeaders.forEach(h => this.logger.warn(`Excel header not matched: ${h}`));
      }

      // For each row, track header occurrences only within the specified column range
      const headerSeenCount: Record<string, number> = {};
      const userResponses: any[] = [];
      // Reset headerSeenCount for each row to ensure correct mapping within the range
      // Only process columns strictly between startIdx and endIdx
      for (let i = startIdx; i <= endIdx; i++) {
        const header = worksheetHeaders[i];
        if (!header) continue;
        const headerText = header.trim();
        headerSeenCount[headerText] = (headerSeenCount[headerText] || 0) + 1;
        let scoreStr = row[`${worksheetHeaders[i]}_1`] ;
        if(scoreStr === undefined) {
          scoreStr = row[`${worksheetHeaders[i]}`];
        }
        if (!scoreStr) continue;
        // Get the nth occurrence of this question within the range
        const qArr = questionOccurrences[headerText];
        if (!qArr || qArr.length < headerSeenCount[headerText]) continue;
        const question = qArr[headerSeenCount[headerText] - 1];
        if (!question) continue;
        let score = typeof scoreStr === 'string' ? Number(scoreStr.replace('%', '').trim()) * 100 : scoreStr * 100;
        score = Number(score);
        if (isNaN(score)) continue;
        let answerObj: any = null;
        if (Array.isArray(question.answerOptions)) {
          answerObj = question.answerOptions.find(a => Number(a.score) === score);
        }
        const resObj = {
          userId,
          assessmentId: assessmentDetail._id,
          userAssessmentId: userAssessment._id,
          questionId: question._id,
          answerId: answerObj._id,
          categoryId: question.categoryId,
          dimensionId: question.dimensionId,
          score,
        };
        userResponses.push(resObj);
      }
      if (userResponses.length) {
        let response = await this.userAssessmentResponseModel.insertMany(userResponses);
        this.logger.log(`Inserted ${response.length} UserAssessmentResponses for ${email}`);
      }
    }
    return true;
  }

  /**
   * Utility to convert Excel column letter (A, JU) to zero-based index.
   */
  private columnLetterToIndex(letter: string): number {
    let col = 0;
    for (let i = 0; i < letter.length; i++) {
      col *= 26;
      col += letter.charCodeAt(i) - 64;
    }
    return col - 1;
  }
}
