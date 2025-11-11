// types/question.ts

export enum QuestionStatus {
  OPEN = "OPEN",
  ANSWERED = "ANSWERED",
  NEEDS_HELP = "NEEDS_HELP",
  CLOSED = "CLOSED",
}

export enum DifficultyLevel {
  BEGINNER = "BEGINNER",
  INTERMEDIATE = "INTERMEDIATE",
  ADVANCED = "ADVANCED",
}

export interface UserSummary {
  id: number;
  fullName: string;
  userType: "EXPERT" | "REGULAR_USER" | "ADMIN";
}

import type { Answer } from "./answer";

export interface Question {
  id: number;
  userId: number;
  title: string;
  description: string;
  status: QuestionStatus;
  difficultyLevel: DifficultyLevel;
  createdAt: string;
  // Optional tags associated with the question
  tags?: string[];
  // Author of the question (optional depending on API include)
  user?: UserSummary;
  // Optional derived data often returned by APIs
  views?: number;
  _count?: {
    answers: number;
  };
  acceptedSolution?: Answer | null;
  answers?: Answer[];
}

export interface QuestionListResponse {
  data: Question[];
  pagination: {
    page: number;
    totalPages: number;
    limit: number;
    total: number;
  };
}
