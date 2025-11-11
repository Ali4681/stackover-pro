// components/AuthGate.tsx
import { useRootNavigationState, useRouter, useSegments } from "expo-router";
import { PropsWithChildren, useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { useIsAuthenticated } from "../hooks/useAuth";

export default function AuthGate({ children }: PropsWithChildren) {
  const { isAuthenticated, loading } = useIsAuthenticated();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    if (!navigationState?.key || loading) return;

    const inAuthScreen = segments[0] === "sign-in" || segments[0] === "sign-up";

    if (!isAuthenticated && !inAuthScreen) {
      router.replace("/sign-in");
    } else if (isAuthenticated && inAuthScreen) {
      router.replace("/question");
    }
  }, [isAuthenticated, loading, segments, navigationState?.key, router]);

  if (!navigationState?.key || loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <>{children}</>;
}
