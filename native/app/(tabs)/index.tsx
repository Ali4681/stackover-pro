// app/(tabs)/index.tsx
import { Text, TouchableOpacity, View } from "react-native";
import { useProfile, useSignOut } from "../../hooks/useAuth";
import { useRegisterPushToken } from "../../hooks/usePushNotifications";

export default function HomeTab() {
  const { data: user } = useProfile();
  const { mutate: signOut, isPending } = useSignOut();
  useRegisterPushToken();

  return (
    <View style={{ flex: 1, padding: 20, gap: 12 }}>
        <Text style={{ fontSize: 22, fontWeight: "700" }}>
          Hello, {user?.fullName}
        </Text>
        <Text>User type: {user?.userType}</Text>

        <TouchableOpacity
          onPress={() => signOut()}
          disabled={isPending}
          style={{
            backgroundColor: "#ef4444",
            padding: 12,
            borderRadius: 10,
            alignItems: "center",
            marginTop: 16,
          }}
        >
          <Text style={{ color: "white", fontWeight: "700" }}>
            {isPending ? "Signing out..." : "Sign Out"}
          </Text>
        </TouchableOpacity>
      </View>
  );
}
