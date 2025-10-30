// seed.ts or bootstrap.ts
import { NestFactory } from '@nestjs/core';
import { SeedModule } from './db/seeders/seed.module';
import { AppointmentTypeSeeder } from './db/seeders/appointment-type.seeder';
import { CompanySeeder } from './db/seeders/company.seeder';
import { GlobalCodeCategorySeeder } from './db/seeders/global-code-category.seeder';
import { RoleSeeder } from './db/seeders/role.seeder';
import { UserSeeder } from './db/seeders/user.seeder';
import { LoggerService } from './logger/logger.service';


/**
 * Bootstrap function to seed the database with initial data.
 *
 */
async function bootstrap() {
  const app = await NestFactory.createApplicationContext(SeedModule);
  const logger = new LoggerService();
  const companySeeder = app.get(CompanySeeder);
  const appointmentTypeSeeder = app.get(AppointmentTypeSeeder);
  const globalCodeCategorySeeder = app.get(GlobalCodeCategorySeeder);
  const roleSeeder = app.get(RoleSeeder);
  const userSeeder = app.get(UserSeeder);
  try {
    logger.log('🌱 Starting seeding process...');
    const company = await companySeeder.seed();
    await appointmentTypeSeeder.seed(company._id);
    await globalCodeCategorySeeder.seed(company._id);
    const roles = await roleSeeder.seed(company._id);
    const adminRole = roles.find(r => r.role === 'admin');
    if (!adminRole) {
      logger.error('Admin role not found during seeding.');
      throw new Error('Admin role not found during seeding.');
    }
    await userSeeder.seed(company._id, adminRole._id);
    logger.log('🌱 Seeding completed successfully.');
  } catch (error) {
    logger.error('Seeding failed:', error);
  } finally {
    await app.close();
  }
}

bootstrap();
