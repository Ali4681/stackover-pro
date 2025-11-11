import { useQuery } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useAnswers,
  useCreateAnswer,
  useCreateReply,
  useDeleteAnswer,
  useReplies,
  useUnvoteAnswer,
  useUpdateAnswer,
  useVoteAnswer,
} from "../../hooks/useAnswers";
import { useProfile } from "../../hooks/useAuth";
import {
  useAcceptAnswer,
  useDeleteQuestion,
  useUpdateQuestion,
} from "../../hooks/useQuestions";
import { QuestionAPI } from "../../services/question.service";
import type { Answer } from "../../types/answer";

const { width } = Dimensions.get("window");

export default function QuestionDetailPage() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const questionId = Number(id);
  const validId = Number.isFinite(questionId) && questionId > 0;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["question", questionId],
    queryFn: () => QuestionAPI.getById(questionId),
    enabled: validId,
  });

  const {
    data: answersData,
    isLoading: answersLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useAnswers(validId ? questionId : undefined, 10);
  const createAnswer = useCreateAnswer(questionId);
  const voteAnswer = useVoteAnswer(questionId);
  const unvoteAnswer = useUnvoteAnswer(questionId);
  const { data: me } = useProfile();
  const acceptAnswer = useAcceptAnswer(questionId);
  const updateQuestion = useUpdateQuestion(questionId);
  const deleteQuestion = useDeleteQuestion(questionId);
  const updateAnswer = useUpdateAnswer(questionId);
  const deleteAnswer = useDeleteAnswer(questionId);

  const [answerContent, setAnswerContent] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const contentRef = useRef<any>(null);
  const [showQuestionMenu, setShowQuestionMenu] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(false);
  const [editTitle, setEditTitle] = useState<string>("");
  const [editDescription, setEditDescription] = useState<string>("");
  const [openAnswerMenuId, setOpenAnswerMenuId] = useState<number | null>(null);
  const [editingAnswerId, setEditingAnswerId] = useState<number | null>(null);
  const [editingAnswerText, setEditingAnswerText] = useState<string>("");
  const [showComposeBox, setShowComposeBox] = useState(false);

  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    if (data) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [data]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.loadingText}>Loading question...</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (isError || !data) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.errorContainer}>
          <View style={styles.errorCard}>
            <Text style={styles.errorEmoji}>😕</Text>
            <Text style={styles.errorTitle}>Question Not Found</Text>
            <Text style={styles.errorText}>
              We couldn't load this question. It may have been deleted or you
              don't have access.
            </Text>
            <TouchableOpacity
              style={styles.errorButton}
              onPress={() => router.back()}
            >
              <Text style={styles.errorButtonText}>← Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  const question = data;
  const answers = answersData?.items ?? [];

  const submitAnswer = async () => {
    const content = answerContent.trim();
    if (!content) return;
    try {
      await createAnswer.mutateAsync({
        questionId,
        content,
        codeSnippet: codeSnippet.trim() ? codeSnippet.trim() : undefined,
      });
      setAnswerContent("");
      setCodeSnippet("");
      setShowComposeBox(false);
    } catch (e: any) {
      Alert.alert(
        "Failed to post answer",
        e?.response?.data?.message || e?.message || "Please try again."
      );
    }
  };

  const getStatusStyle = (status: string) => {
    switch (status?.toUpperCase()) {
      case "OPEN":
        return { bg: "#10B981", text: "Open", icon: "●" };
      case "CLOSED":
        return { bg: "#EF4444", text: "Closed", icon: "✕" };
      case "PENDING":
        return { bg: "#F59E0B", text: "Pending", icon: "◐" };
      default:
        return { bg: "#6B7280", text: "Unknown", icon: "?" };
    }
  };

  const getDifficultyStyle = (difficulty: string) => {
    switch (difficulty?.toUpperCase()) {
      case "BEGINNER":
        return { bg: "#10B981", gradient: ["#10B981", "#059669"], icon: "★" };
      case "INTERMEDIATE":
        return { bg: "#F59E0B", gradient: ["#F59E0B", "#D97706"], icon: "★★" };
      case "ADVANCED":
        return { bg: "#EF4444", gradient: ["#EF4444", "#DC2626"], icon: "★★★" };
      default:
        return { bg: "#6B7280", gradient: ["#6B7280", "#4B5563"], icon: "?" };
    }
  };

  function AnswerReplies({ parentId }: { parentId: number }) {
    const {
      data: repliesData,
      fetchNextPage,
      hasNextPage,
      isFetchingNextPage,
    } = useReplies(parentId, 10);
    const replies = repliesData?.items ?? [];
    const [replyText, setReplyText] = useState("");
    const [showReplyInput, setShowReplyInput] = useState(false);
    const createReply = useCreateReply(parentId);

    const onSubmit = async () => {
      if (!replyText.trim()) return;
      await createReply.mutateAsync({
        parentAnswerId: parentId,
        content: replyText.trim(),
      });
      setReplyText("");
      setShowReplyInput(false);
    };

    return (
      <View style={styles.repliesContainer}>
        {replies.length > 0 && (
          <View style={styles.repliesHeader}>
            <View style={styles.repliesDivider} />
            <Text style={styles.repliesCount}>
              {replies.length} {replies.length === 1 ? "Reply" : "Replies"}
            </Text>
          </View>
        )}

        {replies.map((r: any, idx: number) => (
          <View
            key={r.id}
            style={[
              styles.replyCard,
              idx === replies.length - 1 && styles.lastReplyCard,
            ]}
          >
            <View style={styles.replyHeader}>
              <View style={styles.replyAvatar}>
                <Text style={styles.replyAvatarText}>
                  {r.user?.fullName?.charAt(0)?.toUpperCase() || "U"}
                </Text>
              </View>
              <View style={styles.replyInfo}>
                <Text style={styles.replyAuthor}>
                  {r.user?.fullName || "Anonymous"}
                </Text>
                <Text style={styles.replyDate}>
                  {new Date(r.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </Text>
              </View>
            </View>
            <Text style={styles.replyContent}>{r.content}</Text>
          </View>
        ))}

        {hasNextPage && (
          <TouchableOpacity
            onPress={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            style={styles.loadMoreReplies}
          >
            <Text style={styles.loadMoreRepliesText}>
              {isFetchingNextPage
                ? "Loading..."
                : `Load ${replies.length > 0 ? "more" : ""} replies`}
            </Text>
          </TouchableOpacity>
        )}

        {showReplyInput ? (
          <View style={styles.replyInputContainer}>
            <TextInput
              placeholder="Write a thoughtful reply..."
              value={replyText}
              onChangeText={setReplyText}
              style={styles.replyInput}
              multiline
              autoFocus
            />
            <View style={styles.replyActions}>
              <TouchableOpacity
                onPress={onSubmit}
                disabled={!replyText.trim()}
                style={[
                  styles.replySubmit,
                  !replyText.trim() && styles.replySubmitDisabled,
                ]}
              >
                <Text style={styles.replySubmitText}>Post Reply</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setShowReplyInput(false)}
                style={styles.replyCancel}
              >
                <Text style={styles.replyCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            onPress={() => setShowReplyInput(true)}
            style={styles.replyButton}
          >
            <Text style={styles.replyButtonText}>💬 Add a reply</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const statusStyle = getStatusStyle(question.status);
  const difficultyStyle = question.difficultyLevel
    ? getDifficultyStyle(question.difficultyLevel)
    : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Modern Header with Glassmorphism */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Question Details</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.container}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View
          style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
        >
          {/* Premium Question Card */}
          <View style={styles.questionCard}>
            {/* Status Bar with Gradient */}
            <View style={styles.questionTopBar}>
              <View
                style={[styles.statusPill, { backgroundColor: statusStyle.bg }]}
              >
                <Text style={styles.statusIcon}>{statusStyle.icon}</Text>
                <Text style={styles.statusText}>{statusStyle.text}</Text>
              </View>

              {difficultyStyle && (
                <View
                  style={[
                    styles.difficultyPill,
                    { backgroundColor: difficultyStyle.bg },
                  ]}
                >
                  <Text style={styles.difficultyIcon}>
                    {difficultyStyle.icon}
                  </Text>
                  <Text style={styles.difficultyText}>
                    {question.difficultyLevel}
                  </Text>
                </View>
              )}

              <View style={{ flex: 1 }} />

              <Text style={styles.dateText}>
                {new Date(question.createdAt).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </Text>
              {me?.id === question.userId && (
                <View style={{ flexDirection: "row", gap: 8, marginLeft: 8 }}>
                  <TouchableOpacity
                    onPress={() => {
                      setEditingQuestion(true);
                      setEditTitle(question.title);
                      setEditDescription(question.description);
                    }}
                  >
                    <Text style={styles.menuItem}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() =>
                      Alert.alert("Delete Question", "Are you sure you want to delete this question?", [
                        { text: "Cancel", style: "cancel" },
                        {
                          text: "Delete",
                          style: "destructive",
                          onPress: async () => {
                            try {
                              await deleteQuestion.mutateAsync();
                              router.replace("/question");
                            } catch (e) {
                              Alert.alert("Failed", "Could not delete question");
                            }
                          },
                        },
                      ])
                    }
                  >
                    <Text style={styles.menuItemDanger}>Delete</Text>
                  </TouchableOpacity>
                </View>
              )}

              {me?.id === question.userId && (
                <View>
                  <TouchableOpacity
                    onPress={() => setShowQuestionMenu((v) => !v)}
                    style={styles.menuTrigger}
                  >
                    <Text style={styles.menuDots}>...</Text>
                  </TouchableOpacity>
                  {showQuestionMenu && (
                    <View style={styles.dropdownMenu}>
                      <TouchableOpacity
                        onPress={() => {
                          setShowQuestionMenu(false);
                          setEditingQuestion(true);
                          setEditTitle(question.title);
                          setEditDescription(question.description);
                        }}
                        style={styles.menuOption}
                      >
                        <Text style={styles.menuOptionIcon}>✏️</Text>
                        <Text style={styles.menuOptionText}>Edit</Text>
                      </TouchableOpacity>
                      <View style={styles.menuDivider} />
                      <TouchableOpacity
                        onPress={() => {
                          setShowQuestionMenu(false);
                          Alert.alert(
                            "Delete Question",
                            "Are you sure you want to delete this question?",
                            [
                              { text: "Cancel", style: "cancel" },
                              {
                                text: "Delete",
                                style: "destructive",
                                onPress: async () => {
                                  try {
                                    await deleteQuestion.mutateAsync();
                                    router.replace("/question");
                                  } catch (e) {
                                    Alert.alert(
                                      "Failed",
                                      "Could not delete question"
                                    );
                                  }
                                },
                              },
                            ]
                          );
                        }}
                        style={styles.menuOption}
                      >
                        <Text style={styles.menuOptionIcon}>🗑️</Text>
                        <Text style={styles.menuOptionTextDanger}>Delete</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Question Content */}
            {editingQuestion ? (
              <View style={styles.editContainer}>
                <TextInput
                  value={editTitle}
                  onChangeText={setEditTitle}
                  style={styles.editTitleInput}
                  placeholder="Question title"
                  placeholderTextColor="#9CA3AF"
                />
                <TextInput
                  value={editDescription}
                  onChangeText={setEditDescription}
                  style={styles.editDescInput}
                  multiline
                  placeholder="Describe your question in detail..."
                  placeholderTextColor="#9CA3AF"
                />
                <View style={styles.editActions}>
                  <TouchableOpacity
                    style={styles.saveButton}
                    onPress={async () => {
                      try {
                        await updateQuestion.mutateAsync({
                          title: editTitle.trim(),
                          description: editDescription.trim(),
                        });
                        setEditingQuestion(false);
                      } catch (e) {
                        Alert.alert("Failed", "Could not update question");
                      }
                    }}
                  >
                    <Text style={styles.saveButtonText}>💾 Save Changes</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.cancelButton}
                    onPress={() => setEditingQuestion(false)}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <>
                <Text style={styles.questionTitle}>{question.title}</Text>
                <Text style={styles.questionDescription}>
                  {question.description}
                </Text>
              </>
            )}

            {/* Enhanced Stats */}
            <View style={styles.statsGrid}>
              <View style={styles.statBox}>
                <View style={styles.statIconContainer}>
                  <Text style={styles.statIcon}>💬</Text>
                </View>
                <Text style={styles.statValue}>{answers.length}</Text>
                <Text style={styles.statLabel}>Answers</Text>
              </View>

              <View style={styles.statBox}>
                <View style={styles.statIconContainer}>
                  <Text style={styles.statIcon}>👁️</Text>
                </View>
                <Text style={styles.statValue}>{question.views || 0}</Text>
                <Text style={styles.statLabel}>Views</Text>
              </View>

              <View style={styles.statBox}>
                <View style={styles.statIconContainer}>
                  <Text style={styles.statIcon}>↩️</Text>
                </View>
                <Text style={styles.statValue}>
                  {question._count?.answers || 0}
                </Text>
                <Text style={styles.statLabel}>Replies</Text>
              </View>
            </View>

            {/* Author Card */}
            {question.user && (
              <View style={styles.authorCard}>
                <Text style={styles.authorLabel}>Asked by</Text>
                <View style={styles.authorContent}>
                  <View style={styles.authorAvatar}>
                    <Text style={styles.authorAvatarText}>
                      {question.user.fullName?.charAt(0)?.toUpperCase() || "U"}
                    </Text>
                  </View>
                  <View style={styles.authorDetails}>
                    <Text style={styles.authorName}>
                      {question.user.fullName || "Anonymous"}
                    </Text>
                    <Text style={styles.authorRole}>
                      {question.user.userType || "User"}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* Answers Section */}
          <View style={styles.answersSection}>
            <View style={styles.answersSectionHeader}>
              <View style={styles.answersHeaderLeft}>
                <Text style={styles.answersTitle}>💡 Answers</Text>
                <View style={styles.answersBadge}>
                  <Text style={styles.answersBadgeText}>{answers.length}</Text>
                </View>
              </View>
            </View>

            {/* Floating Compose Button */}
            {!showComposeBox && (
              <TouchableOpacity
                style={styles.floatingComposeBtn}
                onPress={() => setShowComposeBox(true)}
              >
                <Text style={styles.floatingComposeBtnText}>
                  ✍️ Write an Answer
                </Text>
              </TouchableOpacity>
            )}

            {/* Compose Box */}
            {showComposeBox && (
              <View style={styles.composeCard}>
                <View style={styles.composeHeader}>
                  <Text style={styles.composeTitle}>✍️ Your Answer</Text>
                  <TouchableOpacity onPress={() => setShowComposeBox(false)}>
                    <Text style={styles.composeClose}>✕</Text>
                  </TouchableOpacity>
                </View>

                <TextInput
                  ref={contentRef}
                  multiline
                  placeholder="Share your knowledge and help others..."
                  value={answerContent}
                  onChangeText={setAnswerContent}
                  style={styles.composeInput}
                  placeholderTextColor="#9CA3AF"
                />

                <TextInput
                  multiline
                  placeholder="Add code snippet (optional)"
                  value={codeSnippet}
                  onChangeText={setCodeSnippet}
                  style={styles.composeCodeInput}
                  placeholderTextColor="#9CA3AF"
                />

                <View style={styles.composeActions}>
                  <TouchableOpacity
                    onPress={submitAnswer}
                    disabled={createAnswer.isPending || !answerContent.trim()}
                    style={[
                      styles.postButton,
                      (createAnswer.isPending || !answerContent.trim()) &&
                        styles.postButtonDisabled,
                    ]}
                  >
                    <Text style={styles.postButtonText}>
                      {createAnswer.isPending
                        ? "⏳ Posting..."
                        : "🚀 Post Answer"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Answer Cards */}
            {answers && answers.length > 0 ? (
              answers.map((answer: Answer, index: number) => (
                <View
                  key={answer.id}
                  style={[
                    styles.answerCard,
                    answer.isAcceptedSolution && styles.acceptedAnswer,
                  ]}
                >
                  {answer.isAcceptedSolution && (
                    <View style={styles.acceptedBanner}>
                      <Text style={styles.acceptedBannerText}>
                        ✓ Accepted Solution
                      </Text>
                    </View>
                  )}

                  {/* Answer Header */}
                  <View style={styles.answerHeader}>
                    <View style={styles.answerAuthorSection}>
                      <View style={styles.answerAuthorAvatar}>
                        <Text style={styles.answerAuthorAvatarText}>
                          {answer.user?.fullName?.charAt(0)?.toUpperCase() ||
                            "U"}
                        </Text>
                        {me?.id === answer.userId && (
                          <View style={{ flexDirection: "row", gap: 8, marginLeft: 8 }}>
                            <TouchableOpacity
                              onPress={() => {
                                setEditingAnswerId(answer.id);
                                setEditingAnswerText(answer.content || "");
                              }}
                            >
                              <Text style={styles.menuItem}>Edit</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() =>
                                Alert.alert("Delete Answer", "Are you sure?", [
                                  { text: "Cancel", style: "cancel" },
                                  {
                                    text: "Delete",
                                    style: "destructive",
                                    onPress: async () => {
                                      try {
                                        await deleteAnswer.mutateAsync(answer.id);
                                      } catch (e) {
                                        Alert.alert("Failed", "Could not delete answer");
                                      }
                                    },
                                  },
                                ])
                              }
                            >
                              <Text style={styles.menuItemDanger}>Delete</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                      <View>
                        <Text style={styles.answerAuthorName}>
                          {answer.user?.fullName || "Anonymous"}
                        </Text>
                        <Text style={styles.answerDate}>
                          {new Date(answer.createdAt).toLocaleDateString(
                            "en-US",
                            {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            }
                          )}
                        </Text>
                      </View>
                    </View>

                    {me?.id === answer.userId && (
                      <View>
                        <TouchableOpacity
                          onPress={() =>
                            setOpenAnswerMenuId((v) =>
                              v === answer.id ? null : answer.id
                            )
                          }
                        >
                          <Text style={styles.answerMenuDots}>...</Text>
                        </TouchableOpacity>
                        {openAnswerMenuId === answer.id && (
                          <View style={styles.answerDropdown}>
                            <TouchableOpacity
                              onPress={() => {
                                setOpenAnswerMenuId(null);
                                setEditingAnswerId(answer.id);
                                setEditingAnswerText(answer.content || "");
                              }}
                              style={styles.menuOption}
                            >
                              <Text style={styles.menuOptionIcon}>✏️</Text>
                              <Text style={styles.menuOptionText}>Edit</Text>
                            </TouchableOpacity>
                            <View style={styles.menuDivider} />
                            <TouchableOpacity
                              onPress={() => {
                                setOpenAnswerMenuId(null);
                                Alert.alert("Delete Answer", "Are you sure?", [
                                  { text: "Cancel", style: "cancel" },
                                  {
                                    text: "Delete",
                                    style: "destructive",
                                    onPress: async () => {
                                      try {
                                        await deleteAnswer.mutateAsync(
                                          answer.id
                                        );
                                      } catch (e) {
                                        Alert.alert(
                                          "Failed",
                                          "Could not delete answer"
                                        );
                                      }
                                    },
                                  },
                                ]);
                              }}
                              style={styles.menuOption}
                            >
                              <Text style={styles.menuOptionIcon}>🗑️</Text>
                              <Text style={styles.menuOptionTextDanger}>
                                Delete
                              </Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>
                    )}
                  </View>

                  {/* Answer Content */}
                  {editingAnswerId === answer.id ? (
                    <View style={styles.editContainer}>
                      <TextInput
                        value={editingAnswerText}
                        onChangeText={setEditingAnswerText}
                        style={styles.editAnswerInput}
                        multiline
                        placeholderTextColor="#9CA3AF"
                      />
                      <View style={styles.editActions}>
                        <TouchableOpacity
                          style={styles.saveButton}
                          onPress={async () => {
                            try {
                              await updateAnswer.mutateAsync({
                                id: answer.id,
                                payload: { content: editingAnswerText.trim() },
                              });
                              setEditingAnswerId(null);
                              setEditingAnswerText("");
                            } catch (e) {
                              Alert.alert("Failed", "Could not update answer");
                            }
                          }}
                        >
                          <Text style={styles.saveButtonText}>💾 Save</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.cancelButton}
                          onPress={() => setEditingAnswerId(null)}
                        >
                          <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <Text style={styles.answerText}>{answer.content}</Text>
                  )}

                  {/* Answer Actions */}
                  <View style={styles.answerActions}>
                    <TouchableOpacity
                      onPress={() =>
                        voteAnswer.mutate({
                          id: answer.id,
                          voteType: "UPVOTE" as any,
                        })
                      }
                      style={styles.voteButton}
                    >
                      <Text style={styles.voteIcon}>👍</Text>
                      <Text style={styles.voteText}>
                        {answer.upvotesCount || 0}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() =>
                        voteAnswer.mutate({
                          id: answer.id,
                          voteType: "DOWNVOTE" as any,
                        })
                      }
                      style={styles.voteButton}
                    >
                      <Text style={styles.voteIcon}>👎</Text>
                      <Text style={styles.voteText}>
                        {answer.downvotesCount || 0}
                      </Text>
                    </TouchableOpacity>

                    {me?.id === question.userId &&
                      !answer.isAcceptedSolution && (
                        <TouchableOpacity
                          onPress={() => acceptAnswer.mutate(answer.id)}
                          style={styles.acceptButton}
                        >
                          <Text style={styles.acceptButtonText}>✓ Accept</Text>
                        </TouchableOpacity>
                      )}
                  </View>

                  {/* Replies */}
                  <AnswerReplies parentId={answer.id} />
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateIcon}>💭</Text>
                <Text style={styles.emptyStateTitle}>No Answers Yet</Text>
                <Text style={styles.emptyStateText}>
                  Be the first to share your knowledge and help others!
                </Text>
                <TouchableOpacity
                  style={styles.emptyStateButton}
                  onPress={() => {
                    setShowComposeBox(true);
                    setTimeout(() => contentRef.current?.focus(), 300);
                  }}
                >
                  <Text style={styles.emptyStateButtonText}>
                    ✍️ Write First Answer
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {hasNextPage && (
              <TouchableOpacity
                style={styles.loadMoreButton}
                onPress={() => fetchNextPage()}
                disabled={isFetchingNextPage}
              >
                <Text style={styles.loadMoreButtonText}>
                  {isFetchingNextPage
                    ? "⏳ Loading..."
                    : "📥 Load More Answers"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
      </ScrollView>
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
    backgroundColor: "#F9FAFB",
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
    backgroundColor: "#F9FAFB",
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
  errorButton: {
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
  errorButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  backIcon: {
    fontSize: 20,
    color: "#6366F1",
    fontWeight: "600",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  headerSpacer: {
    width: 40,
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  questionCard: {
    backgroundColor: "#FFFFFF",
    margin: 16,
    padding: 24,
    borderRadius: 20,
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  questionTopBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  questionTopBarLeft: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    flex: 1,
  },
  questionTopBarRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginLeft: 8,
  },
  menuContainer: {
    position: "relative",
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusIcon: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },
  statusText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  difficultyPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  difficultyIcon: {
    color: "#FFFFFF",
    fontSize: 10,
  },
  difficultyText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "capitalize",
  },
  dateText: {
    fontSize: 13,
    color: "#9CA3AF",
    fontWeight: "500",
  },
  menuTrigger: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#F9FAFB",
  },
  menuDots: {
    fontSize: 24,
    color: "#111827",
    fontWeight: "700",
    lineHeight: 24,
  },
  dropdownMenu: {
    position: "absolute",
    top: 36,
    right: 0,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 160,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    zIndex: 1000,
  },
  menuOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  menuOptionIcon: {
    fontSize: 16,
  },
  menuOptionText: {
    fontSize: 14,
    color: "#374151",
    fontWeight: "500",
  },
  menuOptionTextDanger: {
    fontSize: 14,
    color: "#EF4444",
    fontWeight: "600",
  },
  menuDivider: {
    height: 1,
    backgroundColor: "#F3F4F6",
    marginVertical: 4,
  },
  editContainer: {
    gap: 12,
  },
  editTitleInput: {
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    fontWeight: "600",
    color: "#111827",
    backgroundColor: "#F9FAFB",
  },
  editDescInput: {
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#374151",
    backgroundColor: "#F9FAFB",
    minHeight: 120,
    textAlignVertical: "top",
  },
  editActions: {
    flexDirection: "row",
    gap: 12,
  },
  saveButton: {
    flex: 1,
    backgroundColor: "#6366F1",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 15,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelButtonText: {
    color: "#6B7280",
    fontWeight: "600",
    fontSize: 15,
  },
  questionTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 12,
    lineHeight: 32,
  },
  questionDescription: {
    fontSize: 16,
    color: "#4B5563",
    lineHeight: 26,
    marginBottom: 24,
  },
  statsGrid: {
    flexDirection: "row",
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    gap: 12,
  },
  statBox: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  statIconContainer: {
    marginBottom: 8,
  },
  statIcon: {
    fontSize: 24,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "500",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  authorCard: {
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  authorLabel: {
    fontSize: 12,
    color: "#6B7280",
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  authorContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  authorAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#6366F1",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  authorAvatarText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 20,
  },
  authorDetails: {
    flex: 1,
  },
  authorName: {
    fontSize: 17,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },
  authorRole: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  answersSection: {
    marginTop: 8,
  },
  answersSectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 8,
  },
  answersHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  answersTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#111827",
  },
  answersBadge: {
    backgroundColor: "#6366F1",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    minWidth: 32,
    alignItems: "center",
  },
  answersBadgeText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  floatingComposeBtn: {
    backgroundColor: "#6366F1",
    marginHorizontal: 16,
    marginBottom: 16,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  floatingComposeBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  composeCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 20,
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 2,
    borderColor: "#6366F1",
  },
  composeHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  composeTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  composeClose: {
    fontSize: 24,
    color: "#9CA3AF",
    fontWeight: "600",
  },
  composeInput: {
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    minHeight: 120,
    textAlignVertical: "top",
    backgroundColor: "#F9FAFB",
    fontSize: 15,
    color: "#374151",
    marginBottom: 12,
  },
  composeCodeInput: {
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    minHeight: 80,
    textAlignVertical: "top",
    backgroundColor: "#1F2937",
    fontSize: 13,
    color: "#F9FAFB",
    fontFamily: "monospace",
    marginBottom: 12,
  },
  composeActions: {
    flexDirection: "row",
    gap: 12,
  },
  postButton: {
    flex: 1,
    backgroundColor: "#6366F1",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#6366F1",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 6,
  },
  postButtonDisabled: {
    opacity: 0.5,
  },
  postButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  answerCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 20,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },
  acceptedAnswer: {
    borderWidth: 2,
    borderColor: "#10B981",
    backgroundColor: "#F0FDF4",
    shadowColor: "#10B981",
    shadowOpacity: 0.15,
  },
  acceptedBanner: {
    backgroundColor: "#10B981",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    alignSelf: "flex-start",
    marginBottom: 16,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  acceptedBannerText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  answerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  answerAuthorSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  answerAuthorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F59E0B",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    shadowColor: "#F59E0B",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  answerAuthorAvatarText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 16,
  },
  answerAuthorName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },
  answerDate: {
    fontSize: 13,
    color: "#9CA3AF",
    fontWeight: "500",
  },
  answerMenuContainer: {
    position: "relative",
  },
  answerMenuTrigger: {
    width: 32,
    height: 32,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 8,
    backgroundColor: "#F9FAFB",
  },
  answerMenuDots: {
    fontSize: 24,
    color: "#111827",
    fontWeight: "700",
    lineHeight: 24,
  },
  answerDropdown: {
    position: "absolute",
    top: 28,
    right: 0,
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 140,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 1,
    borderColor: "#F3F4F6",
    zIndex: 1000,
  },
  editAnswerInput: {
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: "#374151",
    backgroundColor: "#F9FAFB",
    minHeight: 100,
    textAlignVertical: "top",
  },
  answerText: {
    fontSize: 16,
    color: "#374151",
    lineHeight: 26,
    marginBottom: 16,
  },
  answerActions: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  voteButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  voteIcon: {
    fontSize: 16,
  },
  voteText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#374151",
  },
  acceptButton: {
    backgroundColor: "#10B981",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  acceptButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
  voteCountsDisplay: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 16,
    paddingVertical: 8,
  },
  voteCountItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  voteCountIcon: {
    fontSize: 16,
    opacity: 0.7,
  },
  voteCountText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#6B7280",
  },
  repliesContainer: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  repliesHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    gap: 12,
  },
  repliesDivider: {
    flex: 1,
    height: 1,
    backgroundColor: "#E5E7EB",
  },
  repliesCount: {
    fontSize: 13,
    fontWeight: "700",
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  replyCard: {
    backgroundColor: "#F9FAFB",
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  lastReplyCard: {
    marginBottom: 16,
  },
  replyHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  replyAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#8B5CF6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  replyAvatarText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  replyInfo: {
    flex: 1,
  },
  replyAuthor: {
    fontSize: 14,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 2,
  },
  replyDate: {
    fontSize: 12,
    color: "#9CA3AF",
    fontWeight: "500",
  },
  replyContent: {
    fontSize: 14,
    color: "#4B5563",
    lineHeight: 22,
  },
  loadMoreReplies: {
    alignSelf: "flex-start",
    marginBottom: 12,
  },
  loadMoreRepliesText: {
    fontSize: 14,
    color: "#6366F1",
    fontWeight: "600",
  },
  replyInputContainer: {
    gap: 12,
  },
  replyInput: {
    borderWidth: 2,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    padding: 14,
    backgroundColor: "#FFFFFF",
    fontSize: 14,
    color: "#374151",
    minHeight: 80,
    textAlignVertical: "top",
  },
  replyActions: {
    flexDirection: "row",
    gap: 12,
  },
  replySubmit: {
    flex: 1,
    backgroundColor: "#6366F1",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  replySubmitDisabled: {
    opacity: 0.5,
  },
  replySubmitText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 14,
  },
  replyCancel: {
    flex: 1,
    backgroundColor: "#F3F4F6",
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  replyCancelText: {
    color: "#6B7280",
    fontWeight: "600",
    fontSize: 14,
  },
  replyButton: {
    backgroundColor: "#F3F4F6",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  replyButtonText: {
    color: "#6B7280",
    fontWeight: "600",
    fontSize: 14,
  },
  emptyState: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 16,
    padding: 48,
    borderRadius: 20,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#F3F4F6",
    borderStyle: "dashed",
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
    textAlign: "center",
  },
  emptyStateText: {
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 24,
    marginBottom: 24,
  },
  emptyStateButton: {
    backgroundColor: "#6366F1",
    paddingHorizontal: 24,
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
    fontSize: 15,
  },
  loadMoreButton: {
    backgroundColor: "#F3F4F6",
    marginHorizontal: 16,
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  loadMoreButtonText: {
    color: "#6B7280",
    fontWeight: "700",
    fontSize: 15,
  },
  menuItem: {
    color: "#2563EB",
    fontWeight: "700",
    fontSize: 14,
  },
  menuItemDanger: {
    color: "#EF4444",
    fontWeight: "700",
    fontSize: 14,
  },
});
