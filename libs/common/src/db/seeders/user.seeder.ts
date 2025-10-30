import { Injectable } from '@nestjs/common';
import { LoggerService } from '../../logger/logger.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Role } from '../schemas/role.schema';
import { Company } from '../schemas/company.schema';
import { GlobalCode, GlobalCodeCategory, User } from '../schemas';
import * as bcrypt from 'bcryptjs';


@Injectable()
export class UserSeeder {
    constructor(
        @InjectModel(User.name) private readonly userModel: Model<User>,
        @InjectModel(Role.name) private readonly roleModel: Model<Role>,
        @InjectModel(Company.name) private readonly companyModel: Model<Company>,
        @InjectModel(GlobalCode.name) private readonly globalCodeModel: Model<GlobalCode>,
        @InjectModel(GlobalCodeCategory.name) private readonly globalCodeCategoryModel: Model<GlobalCodeCategory>,
      ) {}   

   /**
   * Seeds an admin user for the given company ID.
   */
   private logger = new LoggerService();

   async seed(companyId: string, roleId: string): Promise<void> {
    try {
      this.logger.log(`🌱 Starting user seeding for company: ${companyId}`);
      
      const validCompanyId = new Types.ObjectId(companyId);
      const company = await this.companyModel.findById(validCompanyId);
      if (!company) {
        this.logger.error('Company not found. Aborting user seeding.');
        return;
      }
  
      // Get required reference data for role
      const adminRole = await this.roleModel.findById(roleId);

     // Find global code category documents
      const genderCategory = await this.globalCodeCategoryModel.findOne({
        name: 'Gender',
        companyId: validCompanyId,
      });

      // Find global code for gender
      const userTypeCategory = await this.globalCodeCategoryModel.findOne({
        name: 'User Type',
        companyId: validCompanyId,
      });

      if (!genderCategory || !userTypeCategory) {
        this.logger.error('Missing GlobalCodeCategory for Gender or UserType.');
        return;
      }

      // Find global codes for gender
      const gender = await this.globalCodeModel.findOne({
        value: 'female',
        companyId: new Types.ObjectId(companyId),
        categoryId: genderCategory._id, 
      });


      const userType = await this.globalCodeModel.findOne({
        value: 'individual',
        companyId: new Types.ObjectId(companyId),
        categoryId: userTypeCategory._id, 
      });
  
      if (!adminRole || !gender || !userType) {
        this.logger.error('Missing role or gender or userType. Aborting user seeding.');
        return;
      }
  
      // Check if admin user already exists. If so, skip seeding.
      const existingUser = await this.userModel.findOne({ email: 'admin@yopmail.com' });
      if (existingUser) {
        this.logger.log('Admin user already exists. Skipping seeding.');
        return;
      }
  
      // Hash the password for the admin user
      const hashedPassword = await bcrypt.hash('12345678', 10);
  
      const userSeedData = new this.userModel({
        firstName: 'Lisa',
        lastName: 'Leit',
        email: 'admin@yopmail.com',
        password: hashedPassword,
        isEmailVerified: true,
        isActive: true,
        loginType: 'email',
        token: '',
        profileImageUrl: '',
        bio: '',
        contactDetails: {
          phoneNumber: '+855-494-5483',
          altPhoneNumber: '',
        },
        address: {
          streetAddress: '10900 Research Blvd 160C-2776',
          streetAddress2: '',
          city: 'Austin',
          state: 'Texas',
          zipcode: '78759',
          country: 'USA',
        },
        companyId: company._id,
        userType: userType._id,
        gender: gender._id,
        roles: [adminRole._id],
        meetingLink: '',
        stripeCustomerId: '',
      });
  
      await userSeedData.save();
    } catch (error: any) {
      this.logger.error('Error while seeding user:', error.message);
    }
  }
  

  /**
   * Drops the seeded admin user.
   */
  async drop(): Promise<void> {
    try {
      const deleted = await this.userModel.deleteMany({ email: 'admin@yopmail.com' });
      if (deleted.deletedCount > 0) {
        this.logger.log(`Removed ${deleted.deletedCount} admin user(s)`);
      } else {
        this.logger.log('No admin user found to delete');
      }
    } catch (error: any) {
      this.logger.error('Error while dropping user:', error.message);
    }
  }
}
