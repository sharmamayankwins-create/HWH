import { Injectable } from '@nestjs/common';
import { LoggerService } from '../../logger/logger.service';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Role } from '../schemas/role.schema';
import { Company } from '../schemas/company.schema';

@Injectable()
export class RoleSeeder {
  private logger = new LoggerService();
  constructor(
    @InjectModel(Role.name)
    private readonly roleModel: Model<Role>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<Company>,
  ) {}

  async seed(companyId: string): Promise<Role[]> {
    const seededRoles: Role[] = [];

    try {
      const validCompanyId = new Types.ObjectId(companyId);
      const company = await this.companyModel.findById(validCompanyId);

      if (!company) {
        this.logger.error('Company not found. Aborting role seeding.');
        return [];
      }

      const rolesToSeed = [
        { name: 'admin', permissions: ['*'], companyId },
        { name: 'coach', permissions: ['*'], companyId },
        { name: 'client', permissions: [], companyId },
      ];

      for (const roleName of rolesToSeed) {
        let role = await this.roleModel.findOne({
          role: roleName.name,
          companyId: company._id,
        });

        if (!role) {
          role = await this.roleModel.create({
            companyId: company._id,
            role: roleName.name,
            permissions: roleName.permissions,
            isActive: true,
            isDeleted: false,
          });
          this.logger.log(`Role "${roleName.name}" seeded.`);
        } else {
          this.logger.log(`Role "${roleName.name}" already exists.`);
        }

        seededRoles.push(role);
      }

      return seededRoles;
    } catch (error) {
      this.logger.error('Role seeding failed:', error.message);
      throw error;
    }
  }

  async drop(): Promise<void> {
    await this.roleModel.deleteMany({});
    this.logger.log('Roles collection cleared.');
  }
}
