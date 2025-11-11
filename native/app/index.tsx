// app/index.tsx

import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, View } from "react-native";
import { useIsAuthenticated } from "../hooks/useAuth";

export default function Index() {
  const { isAuthenticated, loading } = useIsAuthenticated();
  const router = useRouter();
  const hasNavigated = useRef(false);

  useEffect(() => {
    if (loading || hasNavigated.current) return;

    hasNavigated.current = true;

    if (isAuthenticated) {
      router.replace("/question");
    } else {
      router.replace("/sign-in");
    }
  }, [isAuthenticated, loading]);

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: "#fff",
      }}
    >
      <ActivityIndicator size="large" />
    </View>
  );
}
