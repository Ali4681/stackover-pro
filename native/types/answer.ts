// types/answer.ts
import type { User } from "./user";

export type VoteType = "UPVOTE" | "DOWNVOTE";

export interface Answer {
  id: number;
  content: string;
  userId: number;
  questionId: number;
  parentAnswerId?: number | null;
  isAcceptedSolution: boolean;
  createdAt: string;
  codeSnippet?: string | null;
  upvotesCount?: number;
  downvotesCount?: number;
  user?: Pick<User, "id" | "fullName" | "userType">;
}

export interface AnswerListPageInfo {
  nextCursor: number | null;
  hasNextPage: boolean;
}

export interface AnswerListCursorResponse {
  data: Answer[];
  pageInfo: AnswerListPageInfo;
}

export interface AnswerListOffsetResponse {
  data: Answer[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export type AnswerListResponse =
  | AnswerListCursorResponse
  | AnswerListOffsetResponse;
