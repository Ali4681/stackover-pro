// hooks/useExpert.ts
import { useMutation } from "@tanstack/react-query";
import { ExpertAPI, SubmitExpertRequestInput } from "../services/expert.service";

export function useSubmitExpertRequest() {
  return useMutation({
    mutationFn: (input: SubmitExpertRequestInput) => ExpertAPI.submitRequest(input),
  });
}

