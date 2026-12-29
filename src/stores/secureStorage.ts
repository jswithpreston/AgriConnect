import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { StateStorage } from "zustand/middleware";

/**
 * zustand persist storage backed by the OS keychain/keystore on native and
 * AsyncStorage on web (where SecureStore is unavailable).
 */
export const secureStorage: StateStorage = {
  getItem: async (name) => {
    if (Platform.OS === "web") return AsyncStorage.getItem(name);
    return SecureStore.getItemAsync(name);
  },
  setItem: async (name, value) => {
    if (Platform.OS === "web") return AsyncStorage.setItem(name, value);
    await SecureStore.setItemAsync(name, value);
  },
  removeItem: async (name) => {
    if (Platform.OS === "web") return AsyncStorage.removeItem(name);
    await SecureStore.deleteItemAsync(name);
  },
};
