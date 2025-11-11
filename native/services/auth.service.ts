// services/auth.service.ts
import * as SecureStore from "expo-secure-store";
import type { AuthDto, SignInResponse } from "../types/auth";
import type { CreateUserDto, User } from "../types/user";
import { http, setAuthToken } from "./http";

const TOKEN_KEY = "access_token";

export const authStorage = {
  async getToken() {
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async setToken(token: string) {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
    setAuthToken(token);
  },
  async clear() {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    setAuthToken(null);
  },
  async primeAxiosFromStorage() {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    setAuthToken(token ?? null);
  },
};

export const AuthAPI = {
  async signIn(dto: AuthDto) {
    const { data } = await http.post<SignInResponse>("/auth/signin", dto);
    await authStorage.setToken(data.token);
    return data.user;
  },

  async signUp(dto: CreateUserDto) {
    const { data } = await http.post("/auth/signup", dto);
    if (data.token) await authStorage.setToken(data.token);
    return data;
  },

  async getProfile(): Promise<User> {
    const { data } = await http.get("/auth/profile");
    return data;
  },

  async signOut() {
    await authStorage.clear();
  },
};
