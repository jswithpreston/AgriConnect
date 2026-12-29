import React from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useTranslation } from "react-i18next";
import theme from "../theme";

/** Loading view shown until the persisted auth state has been rehydrated. */
const SplashScreen: React.FC = () => {
  const { t } = useTranslation();
  return (
    <View style={styles.container} accessibilityLabel={t("common.loading")}>
      <MaterialCommunityIcons name="sprout" size={80} color={theme.colors.white} />
      <Text style={styles.appName}>{t("common.appName")}</Text>
      <Text style={styles.tagline}>{t("common.tagline")}</Text>
      <ActivityIndicator
        color="rgba(255,255,255,0.6)"
        style={styles.loader}
        size="small"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  appName: {
    ...theme.typography.displayLarge,
    color: theme.colors.white,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.sm,
  },
  tagline: { ...theme.typography.bodyLarge, color: "rgba(255,255,255,0.8)" },
  loader: { marginTop: theme.spacing.xxxl },
});

export default SplashScreen;
