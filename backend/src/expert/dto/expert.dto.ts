import { ExpertStatus, ProficiencyLevel } from "@prisma/client";
import { IsEnum, IsIn, IsInt, IsOptional, IsString } from "class-validator";
import { ALL_SPECIALTIES } from "src/constants/specialties";

// DTOs
export class CreateExpertDto {
  @IsInt()
  userId: number;

  @IsString()
  @IsIn(ALL_SPECIALTIES, {
    message: 'primarySpecialty must be one of the supported specialties',
  })
  primarySpecialty: string;

  @IsOptional()
  @IsString()
  verificationNotes?: string;
}

export class UpdateExpertDto {
  @IsOptional()
  @IsString()
  @IsIn(ALL_SPECIALTIES, {
    message: 'primarySpecialty must be one of the supported specialties',
  })
  primarySpecialty?: string;

  @IsOptional()
  @IsEnum(ExpertStatus)
  status?: ExpertStatus;

  @IsOptional()
  @IsString()
  verificationNotes?: string;

  @IsOptional()
  isActive?: boolean;
}

export class AddExpertTagDto {
  @IsInt()
  tagId: number;

  @IsEnum(ProficiencyLevel)
  proficiencyLevel: ProficiencyLevel;
}

export class ExpertFilterDto {
  @IsOptional()
  @IsEnum(ExpertStatus)
  status?: ExpertStatus;

  @IsOptional()
  isActive?: boolean;

  @IsOptional()
  minReliabilityScore?: number;

  @IsOptional()
  @IsString()
  specialty?: string;

  @IsOptional()
  tagId?: number;

  @IsOptional()
  page?: number;

  @IsOptional()
  limit?: number;
}
