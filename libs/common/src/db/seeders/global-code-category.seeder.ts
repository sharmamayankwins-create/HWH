import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { GlobalCodeCategory, GlobalCode } from '../schemas'; // Adjust path
@Injectable()
export class GlobalCodeCategorySeeder {
  private logger = new (require('../../logger/logger.service').LoggerService)();
  constructor(
    @InjectModel(GlobalCodeCategory.name)
    private readonly globalCodeCategoryModel: Model<GlobalCodeCategory>,
    @InjectModel(GlobalCode.name)
    private readonly globalCodeModel: Model<GlobalCode>,
  ) {}

  async seed(companyId: string): Promise<void> {
    try {
      this.logger.log('🌱 Seeding Global Code Categories...');

      // 1. Define categories and their codes
      const seedData = [
        {
          name: 'Language', value: 'language', isEditable: false,
          codes: [
            { name: 'Spanish', value: 'es' },
            { name: 'English', value: 'en' },
          ],
        },
        {
          name: 'Gender', value: 'gender', isEditable: true,
          codes: [
            { name: 'Male', value: 'male' },
            { name: 'Female', value: 'female' },
            { name: 'Other', value: 'other' },
          ],
        },
        {
          name: 'User Type', value: 'userType', isEditable: false,
          codes: [
            { name: 'Individual', value: 'individual' },
          ],
        },
        {
          name: 'Coach Category', value: 'coachCategory', isEditable: false,
          codes: [
            { name: 'Wellness Coach', value: 'wellnessCoach', isEditable: false, },
            { name: 'Holistic Coach', value: 'holisticCoach', isEditable: false, },
          ],
          },
        {
          name: 'HWH Course', value: 'hwhCourse', isEditable: true,
          codes: [
            { name: 'Coach Marketing Brain Hack Project', value: 'Coach Marketing Brain Hack Project',isEditable: false, },
            { name: 'AATC - ACTC Team Coach Training', value: 'aatcActcTeamCoachTraining',isEditable: false, },
            { name: 'Level Two ICF HWH Facilitator Training', value: 'levelTwoICFHWHFacilitatorTraining',isEditable: false, },
            { name: 'ICF Mentoring', value: 'icfMentoring', isEditable: false, },
            { name: 'HWH Hypnotic Coach Training - ACHE Path', value: 'hwhHypnoticCoachTrainingACHEPath', isEditable: false, },
            { name: 'Level One ICF Coach Training', value: 'levelOneICFCoachTraining',isEditable: false, },
            { name: 'Level Three ICF and HWH Coach Training', value: 'levelThreeICFAndHWHCoachTraining', isEditable: false, },
            { name: 'Relationship Coach Training', value: 'relationshipCoachTraining', isEditable: false, },
          ],
        },
        {
          name: 'Appointment Status', value: 'appointmentStatus', isEditable: false,
          codes: [
            { name: 'Pending', value: 'pending', isEditable: false, },
            { name: 'Upcoming', value: 'upcoming', isEditable: false, },
            { name: 'Cancelled', value: 'cancelled', isEditable: false, },
            { name: 'Completed', value: 'completed', isEditable: false, },
          ],
        },
        {
          name: 'Block Time Types', value: 'blockTimeType', isEditable: false,
          codes: [
            { name: 'Multi Days', value: 'multi_day', isEditable: false, },
            { name: 'Recurring', value: 'recurring', isEditable: false, },
            { name: 'Single Day', value: 'single_day', isEditable: false, },
          ],
         },
        { name: 'Discount Type', value: 'discountType', isEditable: false,
          codes: [
            { name: 'Price', value: 'price', isEditable: false, },
            { name: 'Percentage', value: 'percentage', isEditable: false, },
          ],
         },
        { name: 'Coupon Usage Type', value: 'usageType', isEditable: false,
          codes: [
            { name: 'Used Only Once', value: 'usedOnlyOnce', isEditable: false, },
            { name: 'Unlimited', value: 'unlimited', isEditable: false, },
          ],
         },
        {
          name: 'Coupon Category', value: 'couponCategory', isEditable: true,
          codes: [
            { name: 'Assessment', value: 'assessment' },
          ],
        },
        {
          name: 'Support Ticket Status', value: 'supportTicketStatus', isEditable: false,
          codes: [
            { name: 'Open', value: 'open', isEditable: false, },
            { name: 'Closed', value: 'closed', isEditable: false, },
          ],
         },
        {
          name: 'Support Ticket Priority', value: 'supportTicketPriority', isEditable: true,
          codes: [
            { name: 'High', value: 'high' },
            { name: 'Medium', value: 'medium' },
            { name: 'Low', value: 'low' },
          ],
          },
        {
          name: 'Support Ticket Category', value: 'supportTicketCategory', isEditable: true,
          codes: [
            { name: 'Report', value: 'report', isEditable: false, },
            { name: 'Clients', value: 'clients', isEditable: false, },
            { name: 'Coach', value: 'coach', isEditable: false, },
            { name: 'Notifications', value: 'notifications', isEditable: false, },
            { name: 'Transaction History', value: 'transaction_history', isEditable: false, },
            { name: 'Coach', value: 'coach', isEditable: false, },
            { name: 'Assessment', value: 'assessment', isEditable: false, },
            { name: 'Others', value: 'others', isEditable: false, },
          ],
        },
        {
          name: 'FAQ Category', value: 'faqCategory', isEditable: true,
          codes: [
            { name: 'General', value: 'general', isEditable: false, },
            { name: 'Getting Started', value: 'gettingStarted', isEditable: false, },
            { name: 'General', value: 'general',isEditable: false, },
            { name: 'Assessment', value: 'assessment', isEditable: false, },
            { name: 'Certification', value: 'certification',isEditable: false, },
            { name: 'Pricing', value: 'pricing', isEditable: false, },
          ],
         },

        // add other categories with codes similarly...
      ];

      for (const item of seedData) {
        const categoryPayload = {
          name: item.name,
          value: item.value,
          isEditable: item.isEditable,
          isActive: true,
          isDeleted: false,
          companyId,
        };

        // 2. Upsert the category
        const category = await this.globalCodeCategoryModel.findOneAndUpdate(
          { companyId, value: item.value },
          { $set: categoryPayload },
          { new: true, upsert: true },
        );

        this.logger.log(`Category: ${item.name} (${category._id})`);

        // 3. Insert or upsert GlobalCodes for this category
        for (const code of item.codes) {
          const codePayload = {
            name: code.name,
            value: code.value,
            categoryId: category._id,
            companyId,
            isActive: true,
            isDeleted: false,
            isParent: true,
            isEditable: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          };

          const result = await this.globalCodeModel.updateOne(
            { companyId, categoryId: category._id, value: code.value },
            { $set: codePayload },
            { upsert: true },
          );

          if (result.upsertedCount) {
            this.logger.log(`  ↳ Inserted Code: ${code.name}`);
          } else if (result.modifiedCount) {
            this.logger.log(`  ↳ Updated Code: ${code.name}`);
          } else {
            this.logger.log(`  ↳ Skipped Code: ${code.name}`);
          }
        }
      }

      this.logger.log('Global Code Categories and Codes seeded successfully!');
    } catch (error: any) {
      this.logger.error('Error during seeding:', error.message);
    }
  }

  async drop(companyId: string): Promise<void> {
    try {
      const catResult = await this.globalCodeCategoryModel.deleteMany({ companyId });
      const codeResult = await this.globalCodeModel.deleteMany({ companyId });

      this.logger.log(`Deleted ${catResult.deletedCount} Categories`);
      this.logger.log(`Deleted ${codeResult.deletedCount} Codes`);
    } catch (error: any) {
      this.logger.error('Error during dropping seed data:', error.message);
    }
  }
}

