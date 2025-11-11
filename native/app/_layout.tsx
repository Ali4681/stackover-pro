// app/_layout.tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, router } from "expo-router";
import { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { useRegisterPushToken } from "../hooks/usePushNotifications";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function RootLayout() {
  const [client] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={client}>
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShown: false }} />
        <Bootstrap />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}

function Bootstrap() {
  const pushState = useRegisterPushToken();
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    kind: "success" | "error";
  }>({ visible: false, message: "", kind: "success" });

  useEffect(() => {
    if (pushState.state === "success" || pushState.state === "error") {
      const kind = pushState.state;
      setToast({
        visible: true,
        message:
          pushState.message ||
          (kind === "success" ? "Notifications enabled" : "Notifications error"),
        kind,
      });
      const t = setTimeout(() => {
        setToast((s) => ({ ...s, visible: false }));
      }, 3000);
      return () => clearTimeout(t);
    }
  }, [pushState.state, pushState.message]);
  // Ensure notifications show while app is foreground (especially on iOS)
  useEffect(() => {
    (async () => {
      try {
        const Notifications: any = await import("expo-notifications");
        if (Notifications?.setNotificationHandler) {
          Notifications.setNotificationHandler({
            handleNotification: async () => ({
              shouldShowAlert: true,
              shouldPlaySound: false,
              shouldSetBadge: false,
            }),
          });
        }
        if (Notifications?.addNotificationResponseReceivedListener) {
          const sub = Notifications.addNotificationResponseReceivedListener(
            (response: any) => {
              try {
                const data =
                  response?.notification?.request?.content?.data || {};
                const qid = data.questionId ?? data.question_id ?? data.qid;
                if (qid) {
                  const idNum = Number(qid);
                  if (!Number.isNaN(idNum)) {
                    router.push(`/question/${idNum}`);
                  }
                }
                const type = (data.type || data.event || "").toString();
                if (!qid && type.toUpperCase() === "EXPERT_APPROVED") {
                  // Navigate to home or a profile/settings screen if you have one
                  try {
                    router.push("/(tabs)");
                  } catch {}
                }
              } catch {}
            }
          );
          // Foreground listener for real-time handling
          let sub2: any;
          try {
            sub2 = Notifications.addNotificationReceivedListener((notif: any) => {
              try {
                const data = notif?.request?.content?.data || {};
                const t = (data.type || data.event || "").toString();
                if (t.toUpperCase() === "EXPERT_APPROVED") {
                  // Optionally, could route or show a toast here
                  console.log("Expert approved notification received");
                }
              } catch {}
            });
          } catch {}

          return () => {
            try { sub?.remove?.(); } catch {}
            try { sub2?.remove?.(); } catch {}
          };
        }
      } catch {}
    })();
  }, []);
  // Lightweight toast for push registration status
  return toast.visible ? (
    <View
      style={{
        position: "absolute",
        bottom: 24,
        left: 16,
        right: 16,
        backgroundColor: toast.kind === "success" ? "#10B981" : "#EF4444",
        paddingVertical: 12,
        paddingHorizontal: 16,
        borderRadius: 12,
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 3,
        alignSelf: "center",
      }}
    >
      <Text style={{ color: "#fff", fontWeight: "700" }}>
        {toast.message}
      </Text>
    </View>
  ) : null;
}
