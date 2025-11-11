// src/notifications/dto/create-notification.dto.ts
import { IsInt, IsString, IsEnum, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';
import { NotificationChannel } from '@prisma/client';
import { Type } from 'class-transformer';

export class CreateNotificationDto {
  @IsInt()
  @IsNotEmpty()
  expertId: number;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  questionId?: number;

  @IsString()
  @IsNotEmpty()
  notificationText: string;

  @IsEnum(NotificationChannel)
  @IsNotEmpty()
  sentVia: NotificationChannel;

  @IsOptional()
  @IsString()
  type?: string;
}

// src/notifications/dto/update-notification.dto.ts

export class UpdateNotificationDto {
  @IsBoolean()
  @IsOptional()
  isRead?: boolean;
}



export class NotificationFilterDto {
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  expertId?: number;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  isRead?: boolean;

  @IsOptional()
  @IsEnum(NotificationChannel)
  sentVia?: NotificationChannel;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  page?: number = 1;

  @IsOptional()
  @IsInt()
  @Type(() => Number)
  limit?: number = 20;
}

// src/notifications/dto/notification-response.dto.ts

export class NotificationResponseDto {
  id: number;
  expertId: number;
  questionId?: number;
  notificationText: string;
  isRead: boolean;
  sentVia: NotificationChannel;
  type: string;
  createdAt: Date;
  readAt: Date | null;

  // Optional related data
  expert?: {
    id: number;
    user: {
      fullName: string;
      email: string;
    };
  };

  question?: {
    id: number;
    title: string;
  };
}
