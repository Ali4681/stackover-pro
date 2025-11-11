import { IsArray, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString, Min, ArrayUnique } from 'class-validator';
import { DifficultyLevel, QuestionStatus } from '@prisma/client';

export class CreateQuestionDto {
  @IsNotEmpty()
  @IsString()
  title!: string;

  @IsNotEmpty()
  @IsString()
  description!: string;

  @IsOptional()
  @IsEnum(DifficultyLevel)
  difficultyLevel?: DifficultyLevel;

  // Optional: add tags by IDs
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  tagIds?: number[];
}

export class UpdateQuestionDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsEnum(QuestionStatus)
  status?: QuestionStatus;

  @IsOptional()
  @IsEnum(DifficultyLevel)
  difficultyLevel?: DifficultyLevel;
}

export class ListQuestionsDto {
  @IsOptional()
  @IsEnum(QuestionStatus)
  status?: QuestionStatus;

  @IsOptional()
  @IsEnum(DifficultyLevel)
  difficultyLevel?: DifficultyLevel;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  limit?: number;

  // Cursor-based pagination for infinite scroll (prefer this on mobile)
  @IsOptional()
  @IsInt()
  @Min(1)
  cursor?: number;

  @IsOptional()
  includeAnswers?: boolean;
}
