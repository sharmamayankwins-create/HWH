import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AppointmentTypeSeeder } from './appointment-type.seeder';
import { AppointmentType, AppointmentTypesSchema, Company, CompanySchema, GlobalCode, GlobalCodeCategory, GlobalCodeCategorySchema, GlobalCodesSchema, Role, RoleSchema, User, UserSchema } from '../schemas';
import { CompanySeeder } from './company.seeder';
import { GlobalCodeCategorySeeder } from './global-code-category.seeder';
import { RoleSeeder } from './role.seeder';
import { UserSeeder } from './user.seeder';

@Module({
  imports: [
    ConfigModule.forRoot(),
    // Establish MongoDB Connection
    MongooseModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('MONGO_URI'),
      }),
    }),
    MongooseModule.forFeature([
      { name: Company.name, schema: CompanySchema },
      { name: AppointmentType.name, schema: AppointmentTypesSchema },
      { name: GlobalCodeCategory.name, schema: GlobalCodeCategorySchema },
      { name: GlobalCode.name, schema: GlobalCodesSchema },
      { name: Role.name, schema: RoleSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  providers: [CompanySeeder, AppointmentTypeSeeder,GlobalCodeCategorySeeder,RoleSeeder,UserSeeder],
})
export class SeedModule {}