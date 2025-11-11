// hooks/useAnswers.ts
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { AnswerAPI } from "../services/answer.service";
import type {
  AnswerListResponse,
  VoteType,
  AnswerListCursorResponse,
  AnswerListOffsetResponse,
  Answer,
} from "../types/answer";

export function useAnswers(questionId: number | undefined, limit = 10) {
  const enabled = typeof questionId === "number" && Number.isFinite(questionId) && questionId > 0;
  return useInfiniteQuery<
    AnswerListResponse,
    Error,
    { items: Answer[]; pages: AnswerListResponse[]; pageParams: unknown[] },
    any,
    any
  >({
    queryKey: ["answers", { questionId }],
    queryFn: ({ pageParam }) => {
      if (pageParam && typeof pageParam === "object" && "page" in pageParam) {
        return AnswerAPI.listByQuestion(questionId as number, {
          page: (pageParam as { page: number }).page,
          limit,
        });
      }
      return AnswerAPI.listByQuestion(questionId as number, {
        cursor: (pageParam as number | undefined) ?? undefined,
        limit,
      });
    },
    enabled,
    // Start with offset pagination; server returns `pagination` shape
    initialPageParam: { page: 1 },
    getNextPageParam: (lastPage: AnswerListResponse) => {
      if (!lastPage) return undefined as any;
      const maybeCursor = (lastPage as Partial<AnswerListCursorResponse>).pageInfo;
      if (maybeCursor && typeof maybeCursor.hasNextPage === "boolean") {
        return maybeCursor.hasNextPage ? maybeCursor.nextCursor ?? undefined : undefined;
      }
      const maybeOffset = (lastPage as Partial<AnswerListOffsetResponse>).pagination;
      if (maybeOffset && typeof maybeOffset.page === "number" && typeof maybeOffset.totalPages === "number") {
        return maybeOffset.page < maybeOffset.totalPages ? { page: maybeOffset.page + 1 } : undefined;
      }
      // Unknown shape: stop pagination
      return undefined;
    },
    select: (data) => ({
      items: data.pages.flatMap((p) => p.data as Answer[]),
      pages: data.pages,
      pageParams: data.pageParams,
    }),
  });
}

export function useCreateAnswer(questionId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: AnswerAPI.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["answers", { questionId }] });
      qc.invalidateQueries({ queryKey: ["question", questionId] });
    },
  });
}

export function useVoteAnswer(questionId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, voteType }: { id: number; voteType: VoteType }) =>
      AnswerAPI.vote(id, voteType),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["answers", { questionId }] });
    },
  });
}

export function useUnvoteAnswer(questionId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => AnswerAPI.unvote(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["answers", { questionId }] });
    },
  });
}

export function useReplies(parentAnswerId: number | undefined, limit = 10) {
  const enabled = typeof parentAnswerId === "number" && parentAnswerId > 0;
  return useInfiniteQuery<
    AnswerListResponse,
    Error,
    { items: Answer[]; pages: AnswerListResponse[]; pageParams: unknown[] },
    any,
    any
  >({
    queryKey: ["replies", { parentAnswerId }],
    queryFn: ({ pageParam }) => {
      if (pageParam && typeof pageParam === "object" && "page" in pageParam) {
        return AnswerAPI.listReplies(parentAnswerId as number, {
          page: (pageParam as { page: number }).page,
          limit,
        });
      }
      return AnswerAPI.listReplies(parentAnswerId as number, {
        cursor: (pageParam as number | undefined) ?? undefined,
        limit,
      });
    },
    enabled,
    initialPageParam: { page: 1 },
    getNextPageParam: (lastPage: AnswerListResponse) => {
      // Mirror logic from useAnswers
      // @ts-ignore - union narrowing by presence
      const maybeCursor = lastPage.pageInfo;
      if (maybeCursor && typeof maybeCursor.hasNextPage === "boolean") {
        return maybeCursor.hasNextPage ? maybeCursor.nextCursor ?? undefined : undefined;
      }
      // @ts-ignore - union narrowing by presence
      const maybeOffset = lastPage.pagination;
      if (maybeOffset && typeof maybeOffset.page === "number" && typeof maybeOffset.totalPages === "number") {
        return maybeOffset.page < maybeOffset.totalPages ? { page: maybeOffset.page + 1 } : undefined;
      }
      return undefined;
    },
    select: (data) => ({
      items: data.pages.flatMap((p) => p.data as Answer[]),
      pages: data.pages,
      pageParams: data.pageParams,
    }),
  });
}

export function useCreateReply(parentAnswerId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: AnswerAPI.createReply,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["replies", { parentAnswerId }] });
    },
  });
}

export function useUpdateAnswer(questionId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { content?: string; codeSnippet?: string | null } }) =>
      AnswerAPI.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["answers", { questionId }] });
      qc.invalidateQueries({ queryKey: ["question", questionId] });
    },
  });
}

export function useDeleteAnswer(questionId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => AnswerAPI.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["answers", { questionId }] });
      qc.invalidateQueries({ queryKey: ["question", questionId] });
    },
  });
}
