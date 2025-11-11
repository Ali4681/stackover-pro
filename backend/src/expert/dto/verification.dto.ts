import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { VerificationStatus } from '@prisma/client';

export class ApproveVerificationDto {
  @IsOptional()
  @IsString()
  adminNotes?: string;
}

export class RejectVerificationDto {
  @IsOptional()
  @IsString()
  adminNotes?: string;

  @IsNotEmpty()
  @IsString()
  rejectionReason!: string;
}

export class ListVerificationDto {
  @IsOptional()
  @IsEnum(VerificationStatus)
  status?: VerificationStatus;
}

