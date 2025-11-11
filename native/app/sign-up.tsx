// app/(auth)/sign-up.tsx
import SpecialtyDropdown from "../components/SpecialtyDropdown";
import { ExpertAPI } from "../services/expert.service";
import { useSignUp } from "../hooks/useAuth";
import { useSubmitExpertRequest } from "../hooks/useExpert";
import type { UserType } from "../types/auth";
import { Link, router } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";

export default function SignUpScreen() {
  const { mutateAsync, isPending } = useSignUp();
  const { mutateAsync: submitExpertRequest, isPending: isSubmittingExpert } =
    useSubmitExpertRequest();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [userType, setUserType] = useState<UserType>("REGULAR_USER");
  const [selectedSpecialties, setSelectedSpecialties] = useState<string[]>([]);
  const [specialtyCategories, setSpecialtyCategories] = useState<{ name: string; items: string[] }[]>([]);
  const [specialtiesLoaded, setSpecialtiesLoaded] = useState(false);
  const [verificationNotes, setVerificationNotes] = useState("");
  const [document, setDocument] = useState<{
    uri: string;
    name: string;
    type?: string;
  } | null>(null);

  // Load expert specialties from backend
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const cats = await ExpertAPI.getSpecialtyCategories();
        if (mounted) setSpecialtyCategories(cats || []);
      } catch {}
      finally {
        if (mounted) setSpecialtiesLoaded(true);
      }
    })();
    return () => { mounted = false; };
  }, []);

  const pickDocument = async () => {
    try {
      const mod: any = await import("expo-document-picker").catch(() => null);
      if (!mod || !mod.getDocumentAsync) {
        Alert.alert(
          "Document picker unavailable",
          "Please install expo-document-picker to upload files."
        );
        return;
      }
      const res = await mod.getDocumentAsync({
        multiple: false,
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets?.[0]) {
        const file = res.assets[0];
        setDocument({
          uri: file.uri,
          name: file.name || "document",
          type: file.mimeType || undefined,
        });
      }
    } catch (e: any) {
      Alert.alert("File pick failed", e?.message || "Unknown error");
    }
  };

  const submit = async () => {
    try {
      if (userType === "EXPERT") {
        if (selectedSpecialties.length === 0) {
          Alert.alert(
            "Missing specialty",
            "Please select at least one specialty."
          );
          return;
        }
        if (!document) {
          Alert.alert(
            "Document required",
            "Please upload at least one verification document."
          );
          return;
        }
      }

      // Always create base account as REGULAR_USER (omit userType)
      await mutateAsync({ fullName, email, password });

      if (userType === "EXPERT") {
        const primarySpecialty = selectedSpecialties[0];
        const others = selectedSpecialties.slice(1);
        const notesCombined = [
          verificationNotes?.trim() || "",
          others.length ? `Other specialties: ${others.join(", ")}` : "",
        ]
          .filter(Boolean)
          .join("\n");
        await submitExpertRequest({
          primarySpecialty: primarySpecialty.trim(),
          verificationNotes: notesCombined || undefined,
          document,
        });
        Alert.alert(
          "Verification submitted",
          "Your expert verification is pending review."
        );
      } else {
        Alert.alert("Account created", "Please sign in");
      }

      router.replace("/sign-in");
    } catch (e: any) {
      Alert.alert("Sign up failed", e?.response?.data?.message || e.message);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.container}
    >
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.logoContainer}>
                <View style={styles.logo} />
              </View>
              <Text style={styles.title}>Create account</Text>
              <Text style={styles.subtitle}>
                Get started with your free account
              </Text>
            </View>

            {/* Form */}
            <View style={styles.form}>
              {/* Account type selector */}
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Account type</Text>
                <View style={styles.segmented}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => setUserType("REGULAR_USER")}
                    style={[
                      styles.segment,
                      userType === "REGULAR_USER" && styles.segmentActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        userType === "REGULAR_USER" && styles.segmentTextActive,
                      ]}
                    >
                      User
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => setUserType("EXPERT")}
                    style={[
                      styles.segment,
                      userType === "EXPERT" && styles.segmentActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        userType === "EXPERT" && styles.segmentTextActive,
                      ]}
                    >
                      Expert
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {userType === "EXPERT" && (
                <View style={{ gap: 16 }}>
                  {/* NEW DROPDOWN COMPONENT */}
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Specialties</Text>
                    <SpecialtyDropdown
                      selected={selectedSpecialties}
                      onChange={setSelectedSpecialties}
                      placeholder={specialtiesLoaded ? "Choose specialties" : "Loading specialties..."}
                      categories={specialtyCategories}
                    />
                    <Text style={styles.helperText}>
                      Select one or more areas of expertise
                    </Text>
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>
                      Verification notes (optional)
                    </Text>
                    <TextInput
                      placeholder="Briefly describe your expertise or add context"
                      value={verificationNotes}
                      onChangeText={setVerificationNotes}
                      style={[
                        styles.input,
                        { height: 90, textAlignVertical: "top" },
                      ]}
                      multiline
                      numberOfLines={4}
                      placeholderTextColor="#9CA3AF"
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Verification document</Text>
                    <TouchableOpacity
                      onPress={pickDocument}
                      style={styles.outlineButton}
                    >
                      <Text style={styles.outlineButtonText}>
                        {document ? document.name : "Choose file"}
                      </Text>
                    </TouchableOpacity>
                    <Text style={styles.helperText}>
                      Upload a certificate, ID, or proof of expertise
                    </Text>
                  </View>
                </View>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full name</Text>
                <TextInput
                  placeholder="John Doe"
                  value={fullName}
                  onChangeText={setFullName}
                  style={styles.input}
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  placeholder="you@example.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                  style={styles.input}
                  placeholderTextColor="#9CA3AF"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Password</Text>
                <TextInput
                  placeholder="Min. 8 characters"
                  secureTextEntry
                  value={password}
                  onChangeText={setPassword}
                  style={styles.input}
                  placeholderTextColor="#9CA3AF"
                />
                <Text style={styles.helperText}>
                  Must be at least 8 characters
                </Text>
              </View>

              <TouchableOpacity
                onPress={submit}
                disabled={isPending || isSubmittingExpert}
                style={[
                  styles.button,
                  (isPending || isSubmittingExpert) && styles.buttonDisabled,
                ]}
              >
                <Text style={styles.buttonText}>
                  {isPending || isSubmittingExpert
                    ? "Processing..."
                    : "Sign Up"}
                </Text>
              </TouchableOpacity>

              <Text style={styles.termsText}>
                By signing up, you agree to our{" "}
                <Text style={styles.termsLink}>Terms of Service</Text> and{" "}
                <Text style={styles.termsLink}>Privacy Policy</Text>
              </Text>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                Already have an account?{" "}
                <Link href="/sign-in" style={styles.link}>
                  Sign in
                </Link>
              </Text>
            </View>
          </View>

          {/* Background decoration */}
          <View style={styles.gradientCircle1} />
          <View style={styles.gradientCircle2} />
        </ScrollView>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAFAFA",
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 20,
    position: "relative",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 32,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 4,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    zIndex: 10,
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  logoContainer: {
    marginBottom: 24,
  },
  logo: {
    width: 48,
    height: 48,
    backgroundColor: "#000000",
    borderRadius: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: "#6B7280",
    textAlign: "center",
  },
  form: {
    gap: 20,
  },
  segmented: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6",
    borderRadius: 10,
    padding: 4,
    gap: 6,
  },
  segment: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 8,
  },
  segmentActive: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  segmentText: {
    color: "#6B7280",
    fontWeight: "600",
  },
  segmentTextActive: {
    color: "#111827",
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 10,
    padding: 14,
    fontSize: 15,
    color: "#111827",
    backgroundColor: "#FAFAFA",
  },
  helperText: {
    fontSize: 13,
    color: "#6B7280",
    marginTop: 4,
  },
  button: {
    backgroundColor: "#000000",
    padding: 16,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  outlineButton: {
    borderWidth: 1,
    borderColor: "#E5E7EB",
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  outlineButtonText: {
    color: "#111827",
    fontWeight: "600",
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    fontSize: 15,
    letterSpacing: 0.2,
  },
  termsText: {
    fontSize: 13,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 18,
    marginTop: 4,
  },
  termsLink: {
    color: "#6366F1",
    fontWeight: "500",
  },
  footer: {
    marginTop: 32,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    alignItems: "center",
  },
  footerText: {
    fontSize: 14,
    color: "#6B7280",
  },
  link: {
    color: "#6366F1",
    fontWeight: "600",
  },
  gradientCircle1: {
    position: "absolute",
    top: -100,
    right: -100,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "#EEF2FF",
    opacity: 0.5,
  },
  gradientCircle2: {
    position: "absolute",
    bottom: -150,
    left: -150,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: "#F3F4F6",
    opacity: 0.6,
  },
});

