import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AppointmentType, Company } from '../schemas'; // Adjust path if needed

@Injectable()
export class AppointmentTypeSeeder {
  private logger = new (require('../../logger/logger.service').LoggerService)();
  constructor(
    @InjectModel(AppointmentType.name)
    private readonly appointmentTypeModel: Model<AppointmentType>,

    @InjectModel(Company.name)
    private readonly companyModel: Model<Company>,
  ) {}

  /**
   * Seeds appointment types for the given company ID.
   */
  async seed(companyId: string): Promise<void> {
    try {
      // Validate and convert companyId
      const validCompanyId = new Types.ObjectId(companyId);
      const company = await this.companyModel.findById(validCompanyId);

      if (!company) {
         this.logger.log('Company not found. Aborting appointment seeding.');
        return;
      }

      const seedData = [
        {
          companyId: company._id,
          name: 'Assessment Review Free',
          category: 'assessmentReview',
          description: '15 Minutes',
          duration: 15,
        },
      ];

      for (const data of seedData) {
        const result = await this.appointmentTypeModel.updateOne(
          {
            companyId: data.companyId,
            name: data.name,
            category: data.category,
          },
          { $set: data },
          { upsert: true },
        );
        if (result.upsertedCount) {
        this.logger.log('Company not found. Aborting appointment seeding.');
        } else if (result.modifiedCount) {
          this.logger.log(`Updated: ${data.name}`);
        } else {
          this.logger.log(`No changes for: ${data.name}`);
        }
      }

      this.logger.log('Appointment types seeded successfully!');
    } catch (error) {
      this.logger.log('Error while seeding appointment types:', error.message);
    }
  }

  /**
   * Drops all appointment types for a known company.
   */
  async drop(): Promise<void> {
    try {
      const company = await this.companyModel.findOne({
        companyName: 'HAPPY WHOLE HUMAN Inc.',
      });

      if (company) {
        const deleted = await this.appointmentTypeModel.deleteMany({
          companyId: company._id,
        });

        this.logger.log(`Cleared ${deleted.deletedCount} appointment types for company: ${company.companyName}`);
      } else {
        this.logger.log('Company not found. Nothing to drop.');
      }
    } catch (error) {
      this.logger.log('Error while dropping appointment types:', error.message);
    }
  }
}
