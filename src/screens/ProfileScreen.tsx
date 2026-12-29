import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome,
} from "@expo/vector-icons";
import theme from "../theme";
import Avatar from "../components/Avatar";
import Badge from "../components/Badge";
import Button from "../components/Button";
import { useAuthStore } from "../stores/useAuthStore";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";

interface ProfileScreenProps {
  navigation: any;
}

const ProfileScreen: React.FC<ProfileScreenProps> = ({ navigation }) => {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const queryClient = useQueryClient();

  const handleLogout = () => {
    Alert.alert(t("profile.logout"), t("profile.logoutConfirm"), [
      { text: t("common.cancel"), style: "cancel" },
      {
        text: t("profile.logout"),
        style: "destructive",
        onPress: () => {
          // AppNavigator swaps to the Auth stack when the store clears.
          logout();
          queryClient.clear();
        },
      },
    ]);
  };

  if (!user) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header Card */}
        <View style={styles.headerCard}>
          <Avatar name={user.name} size={80} />
          <View style={styles.headerInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{user.name}</Text>
              {user.isVerified && (
                <Ionicons
                  name="checkmark-circle"
                  size={20}
                  color={theme.colors.primary}
                  style={{ marginLeft: 8 }}
                />
              )}
            </View>
            <Badge
              label={user.role === "farmer" ? t("profile.farmerRole") : t("profile.buyerRole")}
              variant="primary"
              size="md"
            />
            <Text style={styles.location}>
              <Ionicons name="location-outline" size={14} />{" "}
              {user.location.district}, {user.location.state}
            </Text>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsContainer}>
          {user.role === "farmer" ? (
            <>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{user.totalSales || 0}</Text>
                <Text style={styles.statLabel}>{t("profile.totalSales")}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{user.rating}</Text>
                <Text style={styles.statLabel}>{t("profile.rating")}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {formatDate(user.joinedDate)}
                </Text>
                <Text style={styles.statLabel}>{t("profile.memberSinceLabel")}</Text>
              </View>
            </>
          ) : (
            <>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>12</Text>
                <Text style={styles.statLabel}>{t("profile.orders")}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{user.rating}</Text>
                <Text style={styles.statLabel}>{t("profile.rating")}</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {formatDate(user.joinedDate)}
                </Text>
                <Text style={styles.statLabel}>{t("profile.memberSinceLabel")}</Text>
              </View>
            </>
          )}
        </View>

        {/* Menu List */}
        <View style={styles.menuSection}>
          <MenuItem
            icon={
              <MaterialCommunityIcons
                name="clipboard-text-outline"
                size={22}
                color={theme.colors.gray600}
              />
            }
            title={t("profile.myListings")}
            subtitle={t("profile.myListingsDesc")}
            onPress={() => navigation.navigate("MyListings")}
          />

          <MenuItem
            icon={
              <Ionicons
                name="person-outline"
                size={22}
                color={theme.colors.gray600}
              />
            }
            title={t("profile.editProfile")}
            subtitle={t("profile.editProfileDesc")}
            onPress={() =>
              Alert.alert(t("profile.prototype"), t("profile.comingSoon"))
            }
          />

          <MenuItem
            icon={
              <Ionicons
                name="language"
                size={22}
                color={theme.colors.gray600}
              />
            }
            title={t("profile.language")}
            subtitle={t("profile.languageValue")}
            onPress={() =>
              Alert.alert(t("profile.prototype"), t("profile.comingSoon"))
            }
          />

          <MenuItem
            icon={
              <Ionicons
                name="notifications-outline"
                size={22}
                color={theme.colors.gray600}
              />
            }
            title={t("profile.notifications")}
            subtitle={t("profile.notificationsDesc")}
            onPress={() =>
              Alert.alert(t("profile.prototype"), t("profile.comingSoon"))
            }
            showToggle
            toggleValue={true}
          />
        </View>

        <View style={styles.menuSection}>
          <MenuItem
            icon={
              <Ionicons
                name="help-circle-outline"
                size={22}
                color={theme.colors.gray600}
              />
            }
            title={t("profile.help")}
            subtitle={t("profile.helpDesc")}
            onPress={() =>
              Alert.alert(t("profile.prototype"), t("profile.comingSoon"))
            }
          />

          <MenuItem
            icon={
              <MaterialCommunityIcons
                name="information-outline"
                size={22}
                color={theme.colors.gray600}
              />
            }
            title={t("profile.about")}
            subtitle={t("profile.aboutDesc")}
            onPress={() =>
              Alert.alert(t("common.appName"), t("profile.aboutBody"))
            }
          />
        </View>

        {/* Logout Button */}
        <View style={styles.logoutContainer}>
          <Button
            title={t("profile.logout")}
            onPress={handleLogout}
            variant="outline"
            size="lg"
            fullWidth
            icon={
              <MaterialCommunityIcons
                name="logout"
                size={20}
                color={theme.colors.error}
              />
            }
            textStyle={{ color: theme.colors.error }}
          />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
};

// --- Reusable Menu Item Component ---
interface MenuItemProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  showToggle?: boolean;
  toggleValue?: boolean;
  onPress: () => void;
}

const MenuItem: React.FC<MenuItemProps> = ({
  icon,
  title,
  subtitle,
  showToggle,
  onPress,
}) => (
  <TouchableOpacity
    activeOpacity={0.7}
    onPress={onPress}
    style={styles.menuItem}
    accessibilityRole={showToggle ? "switch" : "button"}
    accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
    accessibilityState={showToggle ? { checked: true } : undefined}
  >
    <View style={styles.menuItemLeft}>
      {icon}
      <View style={styles.menuItemText}>
        <Text style={styles.menuItemTitle}>{title}</Text>
        {subtitle && <Text style={styles.menuItemSubtitle}>{subtitle}</Text>}
      </View>
    </View>
    {showToggle ? (
      <View style={[styles.toggle, styles.toggleActive]}>
        <View style={styles.toggleKnob} />
      </View>
    ) : (
      <Ionicons name="chevron-forward" size={20} color={theme.colors.gray300} />
    )}
  </TouchableOpacity>
);

// --- Styles ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  headerCard: {
    backgroundColor: theme.colors.surface,
    padding: theme.spacing.xxl,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerInfo: {
    marginTop: theme.spacing.lg,
    alignItems: "center",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  name: {
    ...theme.typography.headingMedium,
    color: theme.colors.gray900,
  },
  location: {
    ...theme.typography.bodySmall,
    color: theme.colors.gray500,
    marginTop: theme.spacing.sm,
  },
  statsContainer: {
    flexDirection: "row",
    backgroundColor: theme.colors.surface,
    paddingVertical: theme.spacing.xl,
    paddingHorizontal: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  statItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    ...theme.typography.labelLarge,
    color: theme.colors.gray900,
    fontWeight: "800",
    marginBottom: 4,
  },
  statLabel: {
    ...theme.typography.labelSmall,
    color: theme.colors.gray500,
    textAlign: "center",
  },
  statDivider: {
    width: 1,
    backgroundColor: theme.colors.border,
    marginHorizontal: theme.spacing.sm,
  },
  menuSection: {
    backgroundColor: theme.colors.surface,
    marginTop: theme.spacing.lg,
    marginHorizontal: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    ...theme.shadows.sm,
    overflow: "hidden",
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: theme.spacing.lg,
    paddingHorizontal: theme.spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  menuItemLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  menuItemText: {
    marginLeft: theme.spacing.md,
    flex: 1,
  },
  menuItemTitle: {
    ...theme.typography.labelLarge,
    color: theme.colors.gray800,
  },
  menuItemSubtitle: {
    ...theme.typography.bodySmall,
    color: theme.colors.gray400,
    marginTop: 2,
  },
  // Fake Toggle UI (Just for prototype visuals)
  toggle: {
    width: 48,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.gray300,
    padding: 2,
    justifyContent: "center",
  },
  toggleActive: {
    backgroundColor: theme.colors.primary,
    alignItems: "flex-end",
  },
  toggleKnob: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: theme.colors.white,
    ...theme.shadows.sm,
  },
  logoutContainer: {
    marginTop: theme.spacing.xxl,
    marginHorizontal: theme.spacing.lg,
  },
});

export default ProfileScreen;
