// services/question.service.ts
import { Question, QuestionListResponse } from "../types/question";
import { http } from "./http";

export const QuestionAPI = {
  async list(page: number = 1, limit = 10): Promise<QuestionListResponse> {
    const { data } = await http.get<QuestionListResponse>("/questions", {
      params: { page, limit },
    });
    return data;
  },

  async getTagCategories() {
    const { data } = await http.get<{ categories: { name: string; items: string[] }[] }>(
      "/questions/tags"
    );
    return data.categories;
  },

  async getById(id: number): Promise<Question> {
    const { data } = await http.get<Question>(`/questions/${id}`);
    return data;
  },

  async create(payload: {
    title: string;
    description: string;
    difficultyLevel?: string;
    // Optional: tags to associate with question (backend supports QUESTION_TAG_CATEGORIES)
    tags?: string[];
  }): Promise<Question> {
    const { data } = await http.post<Question>("/questions", payload);
    return data;
  },

  async update(
    id: number,
    payload: Partial<
      Pick<Question, "title" | "description" | "status" | "difficultyLevel">
    >
  ) {
    const { data } = await http.patch<Question>(`/questions/${id}`, payload);
    return data;
  },

  // RENAME: remove → delete
  async delete(id: number) {
    const { data } = await http.delete<{ message: string }>(`/questions/${id}`);
    return data;
  },

  async acceptAnswer(questionId: number, answerId: number) {
    const { data } = await http.post<{ message: string }>(
      `/questions/${questionId}/accept/${answerId}`,
      {}
    );
    return data;
  },
};
