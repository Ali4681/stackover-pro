import { IsArray, ArrayUnique, IsEnum, IsIn, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { DocumentType } from '@prisma/client';
import { ALL_SPECIALTIES } from 'src/constants/specialties';

export class SubmitExpertRequestDto {
  @IsNotEmpty()
  @IsString()
  @IsIn(ALL_SPECIALTIES, {
    message: 'primarySpecialty must be one of the supported specialties',
  })
  primarySpecialty!: string;

  @IsOptional()
  @IsString()
  verificationNotes?: string;

  @IsOptional()
  @IsEnum(DocumentType)
  documentType?: DocumentType;

  // Optional: initial tags (by ID) to associate with expert profile
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  tagIds?: number[];
}
