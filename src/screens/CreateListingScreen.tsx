import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import theme from "../theme";
import Button from "../components/Button";
import Input from "../components/Input";
import { listingsApi } from "../api/listings";
import { USE_MOCKS } from "../config";
import { useAuthStore } from "../stores/useAuthStore";
import type { RootScreenProps } from "../navigation/types";

const MAX_PHOTOS = 4;

const CROPS = [
  "Matooke",
  "Maize",
  "Beans",
  "Coffee",
  "Simsim",
  "Sweet Potatoes",
  "Cassava",
  "Irish Potatoes",
  "Groundnuts",
  "Cabbage",
];
const UNITS = ["bags (100kg)", "bags (50kg)", "bunches", "kg", "tonnes"];

const CreateListingScreen: React.FC<RootScreenProps<"CreateListing">> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const district = useAuthStore((s) => s.user?.location.district);
  const [crop, setCrop] = useState("");
  const [variety, setVariety] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("bags (100kg)");
  const [price, setPrice] = useState("");
  const [quality, setQuality] = useState<"A" | "B" | "C">("B");
  const [description, setDescription] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);

  const publishMutation = useMutation({
    mutationFn: async (payload: {
      quantity: number;
      price: number;
    }) => {
      const created = await listingsApi.create({
        crop,
        variety,
        quantity: payload.quantity,
        unit,
        price: payload.price,
        pricePer: unit,
        quality,
        description,
        harvestDate: new Date().toISOString(),
        images: USE_MOCKS ? photos : [],
        ...(district
          ? { location: { lat: 0, lng: 0, district, state: "" } }
          : {}),
      });
      let uploadFailed = false;
      if (!USE_MOCKS && created) {
        for (const uri of photos) {
          try {
            await listingsApi.uploadImage(created.id, uri);
          } catch {
            uploadFailed = true;
          }
        }
      }
      return { created, uploadFailed };
    },
    onSuccess: ({ uploadFailed }) => {
      queryClient.invalidateQueries({ queryKey: ["listings"] });
      queryClient.invalidateQueries({ queryKey: ["farmerListings"] });
      queryClient.invalidateQueries({ queryKey: ["trendingCrops"] });
      Alert.alert(
        t("common.success"),
        uploadFailed ? t("listing.photoUploadFailed") : t("listing.published"),
        [{ text: t("common.ok"), onPress: () => navigation.goBack() }],
      );
    },
    onError: () => Alert.alert(t("common.error"), t("listing.publishFailed")),
  });

  const pickPhoto = async () => {
    if (photos.length >= MAX_PHOTOS) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert(t("common.error"), t("listing.permissionPhotos"));
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: 0.7,
      allowsMultipleSelection: false,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotos((prev) => [...prev, result.assets[0].uri]);
    }
  };

  const handlePublish = () => {
    if (!crop || !quantity.trim() || !price.trim()) {
      Alert.alert(t("listing.missingInfo"), t("listing.missingInfoMsg"));
      return;
    }
    const q = Number(quantity);
    const p = Number(price);
    if (!Number.isFinite(q) || !Number.isFinite(p) || q <= 0 || p <= 0) {
      Alert.alert(t("listing.missingInfo"), t("listing.invalidNumber"));
      return;
    }
    publishMutation.mutate({ quantity: q, price: p });
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={t("common.close")}
        >
          <Ionicons name="close" size={28} color={theme.colors.gray800} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("listing.create")}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Photos */}
        <View style={styles.photoRow}>
          {photos.map((uri) => (
            <View key={uri} style={styles.photoThumbWrap}>
              <Image source={{ uri }} style={styles.photoThumb} />
              <TouchableOpacity
                style={styles.photoRemove}
                onPress={() => setPhotos((prev) => prev.filter((u) => u !== uri))}
                accessibilityRole="button"
                accessibilityLabel={t("listing.removePhoto")}
              >
                <Ionicons name="close-circle" size={22} color={theme.colors.error} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
        {photos.length < MAX_PHOTOS && (
          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.imageUploadBox}
            onPress={pickPhoto}
            accessibilityRole="button"
            accessibilityLabel={t("listing.addPhotosOptional")}
          >
            <MaterialCommunityIcons
              name="camera-plus-outline"
              size={32}
              color={theme.colors.gray400}
            />
            <Text style={styles.imageUploadText}>{t("listing.addPhotosOptional")}</Text>
          </TouchableOpacity>
        )}

        {/* Crop Selection */}
        <Text style={styles.sectionLabel}>{t("listing.selectCropLabel")}</Text>
        <View style={styles.chipGrid}>
          {CROPS.map((c) => (
            <TouchableOpacity
              key={c}
              activeOpacity={0.7}
              onPress={() => setCrop(c)}
              accessibilityRole="button"
              accessibilityLabel={c}
              accessibilityState={{ selected: crop === c }}
              style={[styles.chip, crop === c && styles.chipActive]}
            >
              <Text
                style={[styles.chipText, crop === c && styles.chipTextActive]}
              >
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label={t("listing.varietyLabel")}
          value={variety}
          onChangeText={setVariety}
          placeholder="e.g. East African Highland"
        />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Input
              label={t("listing.quantityLabel")}
              value={quantity}
              onChangeText={setQuantity}
              placeholder="e.g. 50"
              keyboardType="numeric"
            />
          </View>
          <View style={{ flex: 1, marginLeft: theme.spacing.md }}>
            <Text style={styles.sectionLabel}>{t("listing.unit")}</Text>
            {UNITS.map((u) => (
              <TouchableOpacity
                key={u}
                activeOpacity={0.7}
                onPress={() => setUnit(u)}
                accessibilityRole="button"
                accessibilityLabel={u}
                accessibilityState={{ selected: unit === u }}
                style={[
                  styles.unitButton,
                  unit === u && styles.unitButtonActive,
                ]}
              >
                <Text
                  style={[styles.unitText, unit === u && styles.unitTextActive]}
                >
                  {u}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Input
          label={t("listing.pricePerUnit")}
          value={price}
          onChangeText={setPrice}
          placeholder="e.g. 25000"
          keyboardType="numeric"
        />

        {/* Quality Selector */}
        <Text style={styles.sectionLabel}>{t("listing.qualityLabel")}</Text>
        <View style={styles.qualityRow}>
          {(["A", "B", "C"] as const).map((q) => (
            <TouchableOpacity
              key={q}
              activeOpacity={0.7}
              onPress={() => setQuality(q)}
              accessibilityRole="button"
              accessibilityLabel={`Grade ${q}`}
              accessibilityState={{ selected: quality === q }}
              style={[
                styles.qualityCard,
                quality === q && styles.qualityCardActive,
              ]}
            >
              <Text style={styles.qualityGrade}>{q}</Text>
              <Text style={styles.qualityDesc}>
                {q === "A" ? t("listing.premium") : q === "B" ? t("listing.standard") : t("listing.economy")}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label={t("listing.description")}
          value={description}
          onChangeText={setDescription}
          placeholder={t("listing.descriptionPlaceholder")}
          multiline
          numberOfLines={4}
          containerStyle={{ height: 120 }}
        />

        <Button
          title={t("listing.publish")}
          onPress={handlePublish}
          loading={publishMutation.isPending}
          fullWidth
          size="lg"
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.md,
  },
  headerTitle: {
    ...theme.typography.headingSmall,
    color: theme.colors.gray900,
  },
  content: {
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xxxl,
  },
  imageUploadBox: {
    height: 160,
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: theme.colors.borderDark,
    borderRadius: theme.borderRadius.lg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: theme.spacing.xxl,
    backgroundColor: theme.colors.gray50,
  },
  photoRow: { flexDirection: "row", flexWrap: "wrap", gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  photoThumbWrap: { width: 80, height: 80 },
  photoThumb: { width: 80, height: 80, borderRadius: theme.borderRadius.md },
  photoRemove: { position: "absolute", top: -6, right: -6 },
  imageUploadText: {
    ...theme.typography.bodyMedium,
    color: theme.colors.gray400,
    marginTop: theme.spacing.sm,
  },
  sectionLabel: {
    ...theme.typography.labelMedium,
    color: theme.colors.gray700,
    marginBottom: theme.spacing.sm,
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.lg,
  },
  chip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.borderRadius.full,
    borderWidth: 1.5,
    borderColor: theme.colors.borderDark,
    backgroundColor: theme.colors.white,
  },
  chipActive: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  chipText: { ...theme.typography.bodySmall, color: theme.colors.gray700 },
  chipTextActive: { color: theme.colors.white, fontWeight: "600" },
  row: { flexDirection: "row", marginBottom: theme.spacing.lg },
  unitButton: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.borderRadius.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginBottom: theme.spacing.sm,
    backgroundColor: theme.colors.white,
  },
  unitButtonActive: {
    backgroundColor: theme.colors.primary50,
    borderColor: theme.colors.primary,
  },
  unitText: { ...theme.typography.bodySmall, color: theme.colors.gray600 },
  unitTextActive: { color: theme.colors.primary, fontWeight: "600" },
  qualityRow: {
    flexDirection: "row",
    gap: theme.spacing.md,
    marginBottom: theme.spacing.xxl,
  },
  qualityCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: theme.spacing.lg,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 2,
    borderColor: theme.colors.border,
  },
  qualityCardActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primary50,
  },
  qualityGrade: {
    ...theme.typography.displayMedium,
    color: theme.colors.gray900,
  },
  qualityDesc: {
    ...theme.typography.bodySmall,
    color: theme.colors.gray500,
    marginTop: 4,
  },
});

export default CreateListingScreen;
