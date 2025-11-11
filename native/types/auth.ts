import { User } from "./user";

// types/auth.ts
export type UserType = "REGULAR_USER" | "EXPERT" | "ADMIN";

export interface AuthDto {
  email: string;
  password: string;
}

export interface PayloadDto {
  id: string;
  email: string;
  username: string;
  phone?: string | null;
  userType: string;
}

export interface SignInResponse {
  token: string; // ✅ matches backend
  user: User;
}
