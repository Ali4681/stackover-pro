// services/user.service.ts
import { http } from "./http";

export const UserAPI = {
  async saveFcmToken(userId: number, fcmToken: string) {
    const { data } = await http.post(`/users/${userId}/fcm-token`, { fcmToken });
    return data;
  },
  async removeFcmToken(userId: number) {
    const { data } = await http.delete(`/users/${userId}/fcm-token`);
    return data;
  },
};

