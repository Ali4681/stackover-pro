// src/expert/expert.module.ts
import { Module } from '@nestjs/common';
import { ExpertService } from './expert.service';
import { ExpertController } from './expert.controller';
import { PrismaService } from 'prisma/prisma.service';
import { NotificationsModule } from 'src/notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [ExpertController],
  providers: [ExpertService, PrismaService],
  exports: [ExpertService],
})
export class ExpertModule {}


