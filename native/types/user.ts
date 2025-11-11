// types/user.ts
import type { UserType } from "./auth";

export interface User {
  id: number;
  email: string;
  password?: string; // never store on client if you can avoid it
  fullName: string;
  phone?: string | null;
  country?: string | null;
  city?: string | null;
  profilePicture?: string | null;
  fcmToken?: string | null;
  userType: UserType;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateUserDto {
  email: string;
  password: string;
  fullName: string;
  phoneNumber?: string;
  country?: string;
  city?: string;
  profilePicture?: string;
  userType?: UserType;
}
