import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import { UserAPI } from "../services/user.service";
import { useProfile } from "./useAuth";

// Show alerts while app is foregrounded
//@ts-ignore
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const RESOLVED_PROJECT_ID: string =
  // 1️⃣ Available when running in Expo Go or development
  (Constants?.expoConfig?.extra?.eas?.projectId as string) ??
  // 2️⃣ Available inside EAS production builds
  (Constants?.easConfig?.projectId as string) ??
  // 3️⃣ Environment variable fallback (for web / local .env)
  (process?.env?.EXPO_PUBLIC_EAS_PROJECT_ID as string) ??
  // 4️⃣ Hardcoded fallback for safety
  "35f9d7fe-aca7-46d1-ab6a-611bb16ab748";
async function getDevicePushTokenSafe(): Promise<string | null> {
  try {
    // Ask for permissions
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== "granted") {
      console.warn("[notifications] Permission not granted");
      return null;
    }

    // Try to get Expo push token (preferred)
    // Requires valid projectId and being logged into Expo Go (for Go builds)
    try {
      const inExpoGo = (Constants as any)?.appOwnership === "expo";
      const options = inExpoGo
        ? (undefined as any)
        : RESOLVED_PROJECT_ID
          ? { projectId: RESOLVED_PROJECT_ID }
          : (undefined as any);
      const expoToken = await Notifications.getExpoPushTokenAsync(options);
      if (expoToken?.data) {
        console.log("[notifications] Expo token:", expoToken.data);
        return expoToken.data;
      }
    } catch (err: any) {
      // Common cause of 403: not logged into Expo Go or no/mismatched projectId
      console.warn(
        "[notifications] getExpoPushTokenAsync failed (Expo Go login or projectId).",
        err?.message || err
      );
    }

    // Fallback: native device token (Android only via FCM)
    if (Platform.OS === "android") {
      try {
        const device = await Notifications.getDevicePushTokenAsync({
          projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
        } as any);
        if (device?.data) {
          console.log("[notifications] Android device token:", device.data);
          return device.data;
        }
      } catch (err: any) {
        console.warn(
          "[notifications] getDevicePushTokenAsync failed:",
          err?.message || err
        );
      }
    }

    return null;
  } catch (e: any) {
    console.warn(
      "[notifications] Failed to get any push token:",
      e?.message || e
    );
    return null;
  }
}

export function useRegisterPushToken() {
  const { data: user } = useProfile();
  const savedRef = useRef<string | null>(null);
  const cachedTokenRef = useRef<string | null>(null);
  const [status, setStatus] = useState<{
    state: "idle" | "syncing" | "success" | "error";
    message?: string;
  }>({ state: "idle" });

  // Preload token once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = await getDevicePushTokenSafe();
      if (cancelled) return;
      if (token) cachedTokenRef.current = token;
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Save token for the logged-in user
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      setStatus({ state: "syncing" });
      const token = cachedTokenRef.current || (await getDevicePushTokenSafe());
      if (cancelled || !token) return;
      if (savedRef.current === token || user.fcmToken === token) return;
      try {
        await UserAPI.saveFcmToken(user.id, token);
        savedRef.current = token;
        console.log("[notifications] Push token synced to server");
        setStatus({ state: "success", message: "Push notifications enabled" });
      } catch (e) {
        console.warn(
          "[notifications] Failed to sync push token:",
          (e as any)?.message || e
        );
        setStatus({
          state: "error",
          message: (e as any)?.message || "Failed to enable notifications",
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.fcmToken]);

  return status;
}
