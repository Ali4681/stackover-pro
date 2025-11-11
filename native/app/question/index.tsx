import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { ActivityIndicator, Animated, FlatList, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useProfile, useSignOut } from "../../hooks/useAuth";
import { useRegisterPushToken } from "../../hooks/usePushNotifications";
import { useQuestions } from "../../hooks/useQuestions";

export default function QuestionListPage() {
  const router = useRouter();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, status } =
    useQuestions();
  const { mutate: signOut, isPending: isSigningOut } = useSignOut();
  const { data: me } = useProfile();
  useRegisterPushToken();

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    if (status === "success") {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [status]);

  if (status === "pending") {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.loadingText}>Loading questions...</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (status === "error") {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorContainer}>
          <View style={styles.errorCard}>
            <Text style={styles.errorEmoji}>⚠️</Text>
            <Text style={styles.errorTitle}>Something went wrong</Text>
            <Text style={styles.errorText}>
              We couldn't load the questions. Please try again.
            </Text>
            <TouchableOpacity style={styles.retryButton}>
              <Text style={styles.retryButtonText}>🔄 Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const questions = data?.pages.flatMap((page) => page.data) ?? [];

  const getStatusStyle = (status: string) => {
    switch (status?.toUpperCase()) {
      case "OPEN":
        return { bg: "#10B981", text: "Open" };
      case "CLOSED":
        return { bg: "#EF4444", text: "Closed" };
      case "PENDING":
        return { bg: "#F59E0B", text: "Pending" };
      default:
        return { bg: "#6B7280", text: "Unknown" };
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Premium Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>💡 Questions</Text>
          <View style={styles.questionCountBadge}>
            <Text style={styles.questionCountText}>{questions.length}</Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {me && (
            <View style={styles.userBadge}>
              <View style={styles.userAvatar}>
                <Text style={styles.userAvatarText}>
                  {me.fullName?.charAt(0)?.toUpperCase() || "U"}
                </Text>
              </View>
            </View>
          )}
          <TouchableOpacity
            onPress={() => {
              signOut();
              router.replace("/sign-in");
            }}
            disabled={isSigningOut}
            style={styles.signOutButton}
          >
            <Text style={styles.signOutText}>{isSigningOut ? "⏳" : "🚪"}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.container}>
        {/* Floating Add Button */}
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push("/question/create")}
        >
          <Text style={styles.addButtonIcon}>✍️</Text>
          <Text style={styles.addButtonText}>Ask a Question</Text>
        </TouchableOpacity>

        {/* Questions List */}
        <Animated.View
          style={{
            flex: 1,
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          <FlatList
            data={questions}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => {
              const statusStyle = getStatusStyle(item.status);
              const isMyQuestion = me?.id === item.userId;

              return (
                <TouchableOpacity
                  style={[
                    styles.questionCard,
                    isMyQuestion && styles.myQuestionCard,
                  ]}
                  onPress={() =>
                    router.push({
                      pathname: "/question/[id]",
                      params: { id: item.id.toString() },
                    })
                  }
                  activeOpacity={0.7}
                >
                  {/* Card Header */}
                  <View style={styles.cardHeader}>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: statusStyle.bg },
                      ]}
                    >
                      <Text style={styles.statusText}>{statusStyle.text}</Text>
                    </View>

                    {isMyQuestion && (
                      <View style={styles.myQuestionBadge}>
                        <Text style={styles.myQuestionText}>👤 You</Text>
                      </View>
                    )}
                  </View>

                  {/* Question Content */}
                  <Text style={styles.questionTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.questionDescription} numberOfLines={3}>
                    {item.description}
                  </Text>

                  {/* Tags */}
                  {(() => {
                    const raw: any = (item as any).tags;
                    const names: string[] = Array.isArray(raw)
                      ? (typeof raw[0] === "string"
                          ? (raw as string[])
                          : (raw as any[]).map((t) => t?.name).filter(Boolean))
                      : [];
                    if (!names || names.length === 0) return null;
                    return (
                      <View style={styles.tagsWrap}>
                        {names.slice(0, 4).map((tag) => (
                          <View key={tag} style={styles.tagChip}>
                            <Text style={styles.tagText}>{tag}</Text>
                          </View>
                        ))}
                        {names.length > 4 && (
                          <View style={styles.tagChipMuted}>
                            <Text style={styles.tagTextMuted}>+{names.length - 4}</Text>
                          </View>
                        )}
                      </View>
                    );
                  })()}

                  {/* Card Footer */}
                  <View style={styles.cardFooter}>
                    <View style={styles.statsRow}>
                      <View style={styles.statItem}>
                        <Text style={styles.statIcon}>💬</Text>
                        <Text style={styles.statText}>
                          {item._count?.answers ?? 0}
                        </Text>
                      </View>

                      <View style={styles.statItem}>
                        <Text style={styles.statIcon}>👁️</Text>
                        <Text style={styles.statText}>{item.views ?? 0}</Text>
                      </View>
                    </View>

                    <View style={styles.authorInfo}>
                      <View style={styles.authorAvatar}>
                        <Text style={styles.authorAvatarText}>
                          {item.user?.fullName?.charAt(0)?.toUpperCase() || "U"}
                        </Text>
                      </View>
                      <Text style={styles.chevronIcon}>›</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            }}
            onEndReached={() => hasNextPage && fetchNextPage()}
            onEndReachedThreshold={0.3}
            ListFooterComponent={
              isFetchingNextPage ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator size="small" color="#6366F1" />
                  <Text style={styles.footerText}>Loading more...</Text>
                </View>
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateIcon}>💭</Text>
                <Text style={styles.emptyStateTitle}>No Questions Yet</Text>
                <Text style={styles.emptyStateText}>
                  Be the first to ask a question and start a discussion!
                </Text>
                <TouchableOpacity
                  style={styles.emptyStateButton}
                  onPress={() => router.push("/question/create")}
                >
                  <Text style={styles.emptyStateButtonText}>
                    ✍️ Ask First Question
                  </Text>
                </TouchableOpacity>
              </View>
            }
          />
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingCard: {
    backgroundColor: "#FFFFFF",
    padding: 40,
    borderRadius: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  loadingText: {
    fontSize: 16,
    color: "#6B7280",
    marginTop: 16,
    fontWeight: "500",
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  errorCard: {
    backgroundColor: "#FFFFFF",
    padding: 32,
    borderRadius: 24,
    alignItems: "center",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  errorEmoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  errorTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 12,
    textAlign: "center",
  },
  errorText: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: "#6366F1",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
  },
  questionCountBadge: {
    backgroundColor: "#6366F1",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 32,
    alignItems: "center",
  },
  questionCountText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  userBadge: {
    flexDirection: "row",
    alignItems: "center",
  },
  userAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#6366F1",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  userAvatarText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  signOutButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FEE2E2",
    justifyContent: "center",
    alignItems: "center",
  },
  signOutText: {
    fontSize: 18,
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#6366F1",
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 16,
    marginBottom: 12,
    gap: 10,
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  addButtonIcon: {
    fontSize: 20,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 17,
  },
  listContent: {
    paddingBottom: 20,
  },
  questionCard: {
    backgroundColor: "#FFFFFF",
    marginBottom: 12,
    borderRadius: 20,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  myQuestionCard: {
    borderWidth: 2,
    borderColor: "#6366F1",
    backgroundColor: "#F5F3FF",
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  myQuestionBadge: {
    backgroundColor: "#EDE9FE",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  myQuestionText: {
    color: "#6366F1",
    fontSize: 11,
    fontWeight: "700",
  },
  questionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
    lineHeight: 24,
  },
  questionDescription: {
    fontSize: 15,
    color: "#6B7280",
    lineHeight: 22,
    marginBottom: 16,
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  tagChip: {
    backgroundColor: "#EEF2FF",
    borderColor: "#E5E7EB",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagText: {
    color: "#4338CA",
    fontSize: 12,
    fontWeight: "700",
  },
  tagChipMuted: {
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagTextMuted: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "700",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statsRow: {
    flexDirection: "row",
    gap: 16,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statIcon: {
    fontSize: 16,
  },
  statText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#6B7280",
  },
  authorInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  authorAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#F59E0B",
    justifyContent: "center",
    alignItems: "center",
  },
  authorAvatarText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 12,
  },
  chevronIcon: {
    fontSize: 24,
    color: "#D1D5DB",
    fontWeight: "600",
  },
  footerLoader: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
    gap: 10,
  },
  footerText: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 80,
    paddingHorizontal: 32,
  },
  emptyStateIcon: {
    fontSize: 72,
    marginBottom: 20,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 12,
    textAlign: "center",
  },
  emptyStateText: {
    fontSize: 16,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 28,
  },
  emptyStateButton: {
    backgroundColor: "#6366F1",
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyStateButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
});

