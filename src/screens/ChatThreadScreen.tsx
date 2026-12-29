import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import theme from "../theme";
import Avatar from "../components/Avatar";
import ChatBubble from "../components/ChatBubble";
import LoadingScreen from "../components/LoadingScreen";
import { useMessages, useSendMessage } from "../hooks/useChat";
import { useAuthStore } from "../stores/useAuthStore";
import { useTranslation } from "react-i18next";
import type { RootScreenProps } from "../navigation/types";

const ChatThreadScreen: React.FC<RootScreenProps<"ChatThread">> = ({
  route,
  navigation,
}) => {
  const { t } = useTranslation();
  const { conversationId, recipientName } = route.params;
  const [text, setText] = useState("");
  const [sendError, setSendError] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const user = useAuthStore((s) => s.user);

  const { data: messages, isLoading } = useMessages(conversationId);
  const sendMessageMutation = useSendMessage();

  useEffect(() => {
    if (messages?.length) {
      scrollTimer.current = setTimeout(
        () => flatListRef.current?.scrollToEnd({ animated: true }),
        100,
      );
    }
    return () => {
      if (scrollTimer.current) clearTimeout(scrollTimer.current);
    };
  }, [messages]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || sendMessageMutation.isPending) return;
    setSendError(false);
    sendMessageMutation.mutate(
      { conversationId, text: trimmed },
      {
        // Only clear the input once the server accepted the message.
        onSuccess: () => setText(""),
        onError: () => setSendError(true),
      },
    );
  };

  if (isLoading) return <LoadingScreen />;

  const canSend = !!text.trim() && !sendMessageMutation.isPending;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel={t("chat.back")}
          hitSlop={10}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color={theme.colors.gray800} />
        </TouchableOpacity>
        <Avatar name={recipientName || t("chat.user")} size={36} />
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{recipientName || t("chat.user")}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardView}
        keyboardVerticalOffset={Platform.OS === "ios" ? 10 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ChatBubble message={item} isOwn={item.senderId === user?.id} />
          )}
          contentContainerStyle={styles.messagesList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        />

        {sendError && (
          <Text style={styles.errorText} accessibilityRole="alert">
            {t("chat.sendFailed")}
          </Text>
        )}

        <View style={styles.inputBar}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              value={text}
              onChangeText={setText}
              placeholder={t("chat.typeMessage")}
              accessibilityLabel={t("chat.typeMessage")}
              placeholderTextColor={theme.colors.gray400}
              multiline
              maxLength={500}
            />
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleSend}
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel={t("chat.send")}
            accessibilityState={{ disabled: !canSend, busy: sendMessageMutation.isPending }}
            style={[styles.sendButton, canSend ? styles.sendActive : styles.sendInactive]}
          >
            <Ionicons name="send" size={20} color={canSend ? "#fff" : theme.colors.gray400} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  backButton: { marginRight: theme.spacing.md },
  headerInfo: { marginLeft: theme.spacing.md },
  errorText: {
    ...theme.typography.bodySmall,
    color: theme.colors.error,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xs,
  },
  headerName: { ...theme.typography.labelLarge, color: theme.colors.gray900 },
  keyboardView: { flex: 1 },
  messagesList: {
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  inputWrapper: {
    flex: 1,
    backgroundColor: theme.colors.gray100,
    borderRadius: theme.borderRadius.full,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm,
    maxHeight: 100,
    justifyContent: "center",
  },
  input: {
    ...theme.typography.bodyLarge,
    color: theme.colors.gray900,
    maxHeight: 80,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: theme.spacing.sm,
  },
  sendButtonActive: { backgroundColor: theme.colors.primary },
  sendButtonInactive: { backgroundColor: theme.colors.gray100 },
  sendActive: { backgroundColor: theme.colors.primary },
  sendInactive: { backgroundColor: theme.colors.gray100 },
});

export default ChatThreadScreen;
