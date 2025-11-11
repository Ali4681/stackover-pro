import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { PrismaService } from 'prisma/prisma.service';
import { UserType } from '@prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.seedAdminUser();
  }

  // ✅ Create admin user only
  async seedAdminUser() {
    try {
      this.logger.log('🌱 Checking for admin user...');

      const existingAdmin = await this.prisma.user.findUnique({
        where: { email: 'admin@example.com' },
      });

      if (existingAdmin) {
        this.logger.log('✅ Admin user already exists - skipping');
        this.logger.log(`📧 Admin Email: ${existingAdmin.email}`);
        return;
      }

      const hashedPassword = await bcrypt.hash('admin123456', 10);

      const admin = await this.prisma.user.create({
        data: {
          email: 'admin@example.com',
          password: hashedPassword,
          fullName: 'Super Admin',
          phone: '+1234567890',
          country: 'USA',
          city: 'New York',
          userType: UserType.ADMIN,
        },
      });

      this.logger.log('🎉 Admin user created successfully!');
      this.logger.log('📧 Email: admin@example.com');
      this.logger.log('🔑 Password: admin123456');
      this.logger.log(`🆔 Admin ID: ${admin.id}`);
    } catch (error: any) {
      this.logger.error('❌ Error seeding admin:', error.message);
    }
  }

  // ✅ Only calls admin seeding now
  async seedAll() {
    await this.seedAdminUser();
  }

  // ⚠️ Clears everything (use with caution)
  async clearDatabase() {
    try {
      this.logger.warn('🗑️  Clearing database...');

      await this.prisma.vote.deleteMany();
      await this.prisma.notification.deleteMany();
      await this.prisma.notificationPreference.deleteMany();
      await this.prisma.answer.deleteMany();
      await this.prisma.questionTag.deleteMany();
      await this.prisma.question.deleteMany();
      await this.prisma.expertTag.deleteMany();
      await this.prisma.reputation.deleteMany();
      await this.prisma.document.deleteMany();
      await this.prisma.verificationRequest.deleteMany();
      await this.prisma.expert.deleteMany();
      await this.prisma.tag.deleteMany();
      await this.prisma.user.deleteMany();

      this.logger.log('✅ Database cleared successfully!');
    } catch (error: any) {
      this.logger.error('❌ Error clearing database:', error.message);
      throw error;
    }
  }
}
