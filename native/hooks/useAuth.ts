// hooks/useAuth.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { AuthAPI, authStorage } from "../services/auth.service";
import type { AuthDto } from "../types/auth";
import type { CreateUserDto, User } from "../types/user";

export function useProfile(enabled = true) {
  return useQuery<User>({
    queryKey: ["auth", "profile"],
    queryFn: AuthAPI.getProfile,
    enabled,
    staleTime: 1000 * 60 * 5,
    retry: false, // Don't retry on 401 errors
  });
}

// Track if we've already primed auth globally
let authPrimed = false;

export function useIsAuthenticated() {
  const [ready, setReady] = useState(authPrimed);
  const { data, isLoading } = useProfile(ready);

  useEffect(() => {
    if (!authPrimed) {
      authStorage.primeAxiosFromStorage().then(() => {
        authPrimed = true;
        setReady(true);
      });
    }
  }, []);

  return {
    user: data,
    isAuthenticated: !!data,
    loading: isLoading || !ready,
  };
}

export function useSignIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: AuthDto) => AuthAPI.signIn(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth", "profile"] });
    },
  });
}

export function useSignUp() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateUserDto) => AuthAPI.signUp(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["auth", "profile"] });
    },
  });
}

export function useSignOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => AuthAPI.signOut(),
    onSuccess: () => {
      qc.removeQueries({ queryKey: ["auth", "profile"] });
    },
  });
}
