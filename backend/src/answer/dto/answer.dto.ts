import { IsInt, IsNotEmpty, IsOptional, IsString, IsEnum, Min } from 'class-validator';
import { VoteType } from '@prisma/client';

export class CreateAnswerDto {
  @IsInt()
  @Min(1)
  questionId!: number;

  @IsNotEmpty()
  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  codeSnippet?: string;
}

export class CreateReplyDto {
  @IsInt()
  @Min(1)
  parentAnswerId!: number;

  @IsNotEmpty()
  @IsString()
  content!: string;

  @IsOptional()
  @IsString()
  codeSnippet?: string;
}

export class UpdateAnswerDto {
  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  codeSnippet?: string;
}

export class ListAnswersDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  questionId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  parentAnswerId?: number;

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
}

export class VoteDto {
  @IsEnum(VoteType)
  voteType!: VoteType;
}
