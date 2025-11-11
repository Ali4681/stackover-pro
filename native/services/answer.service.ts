// services/answer.service.ts
import type { Answer, AnswerListResponse, VoteType } from "../types/answer";
import { http } from "./http";

export const AnswerAPI = {
  async listByQuestion(
    questionId: number,
    params?: { cursor?: number; page?: number; limit?: number }
  ): Promise<AnswerListResponse> {
    const { data } = await http.get<AnswerListResponse>("/answers", {
      params: {
        questionId,
        cursor: params?.cursor,
        page: params?.page,
        limit: params?.limit,
      },
    });
    return data;
  },

  async listReplies(
    parentAnswerId: number,
    params?: { cursor?: number; page?: number; limit?: number }
  ) {
    const { data } = await http.get("/answers/" + parentAnswerId + "/replies", {
      params: {
        cursor: params?.cursor,
        page: params?.page,
        limit: params?.limit,
      },
    });
    return data;
  },

  async createReply(payload: {
    parentAnswerId: number;
    content: string;
    codeSnippet?: string;
  }) {
    const { data } = await http.post(
      "/answers/" + payload.parentAnswerId + "/replies",
      {
        content: payload.content,
        codeSnippet: payload.codeSnippet,
      }
    );
    return data;
  },

  async create(payload: {
    questionId: number;
    content: string;
    codeSnippet?: string;
  }): Promise<Answer> {
    const { data } = await http.post<Answer>("/answers", payload);
    return data;
  },

  async update(
    id: number,
    payload: { content?: string; codeSnippet?: string | null }
  ): Promise<Answer> {
    const { data } = await http.patch<Answer>(`/answers/${id}`, payload);
    return data;
  },

  // RENAME: remove → delete
  async delete(id: number): Promise<{ message: string }> {
    const { data } = await http.delete<{ message: string }>(`/answers/${id}`);
    return data;
  },

  // ADD: updateReply
  async updateReply(id: number, payload: { content?: string }) {
    const { data } = await http.patch(`/answers/replies/${id}`, payload);
    return data;
  },

  // ADD: deleteReply
  async deleteReply(id: number): Promise<{ message: string }> {
    const { data } = await http.delete<{ message: string }>(
      `/answers/replies/${id}`
    );
    return data;
  },

  async vote(
    answerId: number,
    voteType: VoteType
  ): Promise<{ message: string }> {
    const { data } = await http.post<{ message: string }>(
      `/answers/${answerId}/vote`,
      { voteType }
    );
    return data;
  },

  async unvote(answerId: number): Promise<{ message: string }> {
    const { data } = await http.delete<{ message: string }>(
      `/answers/${answerId}/vote`
    );
    return data;
  },
};
