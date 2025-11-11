// hooks/useQuestions.ts
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { QuestionAPI } from "../services/question.service";
import { QuestionListResponse } from "../types/question";

export function useQuestions() {
  return useInfiniteQuery<QuestionListResponse>({
    queryKey: ["questions"],
    queryFn: ({ pageParam }) =>
      QuestionAPI.list(pageParam as number | undefined),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const currentPage = lastPage.pagination.page;
      const totalPages = lastPage.pagination.totalPages;
      return currentPage < totalPages ? currentPage + 1 : undefined;
    },
  });
}

export function useCreateQuestion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: QuestionAPI.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["questions"] });
    },
  });
}

export function useAcceptAnswer(questionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answerId: number) => QuestionAPI.acceptAnswer(questionId, answerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["question", questionId] });
      queryClient.invalidateQueries({ queryKey: ["answers", { questionId }] });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
    },
  });
}

export function useUpdateQuestion(questionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<{ title: string; description: string }>) =>
      QuestionAPI.update(questionId, payload as any),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["question", questionId] });
      queryClient.invalidateQueries({ queryKey: ["questions"] });
    },
  });
}

export function useDeleteQuestion(questionId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => QuestionAPI.remove(questionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["questions"] });
    },
  });
}
