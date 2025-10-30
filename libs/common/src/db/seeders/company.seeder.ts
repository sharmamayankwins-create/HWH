import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Company } from '../schemas/company.schema';

@Injectable()
export class CompanySeeder {
  constructor(
    @InjectModel(Company.name)
    private readonly companyModel: Model<Company>,
  ) {}

  async seed(): Promise<Company> {
    const seedData = {
      companyName: 'HAPPY WHOLE HUMAN Inc.',
      logo: '', 
      address: {
        streetAddress: '10900 Research Blvd 160C-2773',
        streetAddress2: '',
        city: 'Austin',
        state: 'Texas',
        zipcode: '78759',
        country: 'USA',
        cityId: '',
        stateId: '',
        countryId: '',
      },
      primaryContact: {
        primaryFirstName: 'Alice',
        primaryLastName: 'Johnson',
        primaryMobileNumber: '912345678987',
        primaryEmail: 'support@happywholehuman.com',
      },
      isDeleted: false,
      isActive: true,
    };

    try {
      const company = await this.companyModel.findOneAndUpdate(
        { companyName: seedData.companyName },
        { $set: seedData },
        { new: true, upsert: true },
      );
      return company;
    } catch (error) {
      throw error;
    }
  }

  async drop(): Promise<void> {
    await this.companyModel.deleteMany({});
  }
}
