// services/expert.service.ts
import { http } from "./http";

export interface SubmitExpertRequestInput {
  primarySpecialty: string;
  verificationNotes?: string;
  document?: { uri: string; name: string; type?: string } | null;
  documentType?: string; // backend enum name, e.g. 'CERTIFICATION'
  tagIds?: number[]; // optional initial tags to associate with expert profile
}

export const ExpertAPI = {
  async submitRequest(input: SubmitExpertRequestInput) {
    const form = new FormData();
    form.append("primarySpecialty", input.primarySpecialty);
    if (input.verificationNotes) form.append("verificationNotes", input.verificationNotes);
    if (input.documentType) form.append("documentType", input.documentType);
    if (input.tagIds && input.tagIds.length) {
      // Append as repeated fields to play nice with typical Nest parsing
      input.tagIds.forEach((id) => form.append("tagIds", String(id)));
    }

    if (input.document) {
      // Field name must match FilesInterceptor('files', ...)
      form.append("files", {
        // @ts-ignore React Native FormData file object
        uri: input.document.uri,
        name: input.document.name || "document",
        type: input.document.type || "application/octet-stream",
      } as any);
    }

    const { data } = await http.post("/experts/r", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  },
  async getSpecialtyCategories() {
    const { data } = await http.get<{ categories: { name: string; items: string[] }[] }>(
      "/experts/specialties"
    );
    return data.categories;
  },
  async getAvailableTagCategories() {
    const { data } = await http.get<{ categories: { name: string; items: string[] }[] }>(
      "/experts/tags"
    );
    return data.categories;
  },
};
