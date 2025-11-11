// app/question/create.tsx
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useCreateQuestion } from "../../hooks/useQuestions";
import { QuestionAPI } from "../../services/question.service";
import SpecialtyDropdown from "../../components/SpecialtyDropdown";

export default function CreateQuestionPage() {
  const router = useRouter();
  const createQuestion = useCreateQuestion();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficultyLevel, setDifficultyLevel] = useState("BEGINNER");
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [tagCategories, setTagCategories] = useState<{ name: string; items: string[] }[]>([]);
  const [tagsLoaded, setTagsLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const cats = await QuestionAPI.getTagCategories();
        if (mounted) setTagCategories(cats || []);
      } catch {
        // ignore
      } finally {
        if (mounted) setTagsLoaded(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleSubmit = async () => {
    if (!title.trim() || !description.trim()) {
      Alert.alert("Validation Error", "Please fill in all required fields.");
      return;
    }

    if (title.trim().length < 5) {
      Alert.alert("Validation Error", "Title should be at least 5 characters long.");
      return;
    }

    if (description.trim().length < 10) {
      Alert.alert("Validation Error", "Description should be at least 10 characters long.");
      return;
    }

    try {
      await createQuestion.mutateAsync({
        title: title.trim(),
        description: description.trim(),
        difficultyLevel,
        tags: selectedSpecialties.length ? selectedSpecialties : undefined,
      });

      Alert.alert("Success", "Question created successfully!", [
        {
          text: "OK",
          onPress: () => {
            setTitle("");
            setDescription("");
            setDifficultyLevel("BEGINNER");
            router.back();
          },
        },
      ]);
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.message || e.message || "Something went wrong");
    }
  };

  const getDifficultyColor = (level: string) => {
    switch (level) {
      case "BEGINNER":
        return "#4CAF50"; // Green
      case "INTERMEDIATE":
        return "#FF9800"; // Orange
      case "ADVANCED":
        return "#F44336"; // Red
      default:
        return "#1E90FF"; // Blue
    }
  };

  const getDifficultyEmoji = (level: string) => {
    switch (level) {
      case "BEGINNER":
        return "🙂";
      case "INTERMEDIATE":
        return "😅";
      case "ADVANCED":
        return "😬";
      default:
        return "❓";
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <ScrollView
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Create New Question</Text>
            <Text style={styles.subtitle}>Share your coding challenge with the community</Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>
              Question Title <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              placeholder="What's your programming question?"
              placeholderTextColor="#999"
              value={title}
              onChangeText={setTitle}
              style={styles.textInput}
              maxLength={100}
            />
            <Text style={styles.charCount}>{title.length}/100 characters</Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>
              Detailed Description <Text style={styles.required}>*</Text>
            </Text>
            <TextInput
              placeholder="Describe your question in detail. Include any code examples, error messages, or specific requirements..."
              placeholderTextColor="#999"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={8}
              style={[styles.textInput, styles.textArea]}
              textAlignVertical="top"
              maxLength={1000}
            />
            <Text style={styles.charCount}>{description.length}/1000 characters</Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Difficulty Level</Text>
            <TouchableOpacity
              style={[styles.difficultyButton, { borderColor: getDifficultyColor(difficultyLevel) }]}
              onPress={() =>
                setDifficultyLevel((prev) =>
                  prev === "BEGINNER" ? "INTERMEDIATE" : prev === "INTERMEDIATE" ? "ADVANCED" : "BEGINNER"
                )
              }
            >
              <View style={styles.difficultyContent}>
                <View style={styles.difficultyLeft}>
                  <Text style={styles.difficultyEmoji}>{getDifficultyEmoji(difficultyLevel)}</Text>
                  <View>
                    <Text style={styles.difficultyText}>
                      {difficultyLevel.charAt(0) + difficultyLevel.slice(1).toLowerCase()}
                    </Text>
                    <Text style={styles.difficultyHint}>Tap to change level</Text>
                  </View>
                </View>
                <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(difficultyLevel) }]}>
                  <Text style={styles.difficultyBadgeText}>{difficultyLevel}</Text>
                </View>
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Specialties</Text>
            <SpecialtyDropdown
              selected={selectedSpecialties}
              onChange={setSelectedSpecialties}
              placeholder={tagsLoaded ? "Choose tags" : "Loading tags..."}
              categories={tagCategories}
            />
            <Text style={styles.charCount}>
              {selectedSpecialties.length > 0
                ? `${selectedSpecialties.length} selected`
                : "Optional: helps experts find your question"}
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={createQuestion.isPending}
            style={[styles.submitButton, createQuestion.isPending && styles.submitButtonDisabled]}
          >
            {createQuestion.isPending ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={styles.submitButtonText}>Creating Question...</Text>
              </View>
            ) : (
              <Text style={styles.submitButtonText}>Create Question</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => router.back()} style={styles.cancelButton} disabled={createQuestion.isPending}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1 },
  scrollView: { flex: 1 },
  scrollContent: { padding: 20, gap: 16 },
  header: { gap: 4, marginBottom: 8 },
  title: { fontSize: 24, fontWeight: "700", color: "#111827" },
  subtitle: { fontSize: 14, color: "#6B7280" },
  inputContainer: { gap: 8 },
  label: { fontWeight: "700", color: "#374151" },
  required: { color: "#EF4444" },
  textInput: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: "#111827",
    backgroundColor: "#FAFAFA",
  },
  textArea: { height: 160 },
  charCount: { color: "#6B7280", fontSize: 12 },
  difficultyButton: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    backgroundColor: "#FFFFFF",
  },
  difficultyContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  difficultyLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  difficultyEmoji: { fontSize: 20 },
  difficultyText: { fontWeight: "700", color: "#111827" },
  difficultyHint: { color: "#6B7280", fontSize: 12 },
  difficultyBadge: {
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  difficultyBadgeText: { color: "#FFFFFF", fontWeight: "700" },
  submitButton: {
    backgroundColor: "#111827",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  submitButtonDisabled: { opacity: 0.6 },
  loadingContainer: { flexDirection: "row", alignItems: "center", gap: 8 },
  submitButtonText: { color: "#FFFFFF", fontWeight: "700" },
  cancelButton: {
    backgroundColor: "#F3F4F6",
    padding: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  cancelButtonText: { color: "#111827", fontWeight: "700" },
});


