import { IsEnum, IsOptional } from 'class-validator';
import { DocumentType } from '@prisma/client';

export class UploadDocumentsDto {
  @IsOptional()
  @IsEnum(DocumentType)
  documentType?: DocumentType;
}

