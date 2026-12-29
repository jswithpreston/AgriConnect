const apiUrl = process.env.EXPO_PUBLIC_API_URL;
const mocksFlag = process.env.EXPO_PUBLIC_USE_MOCKS;

/**
 * Mocks are ON when explicitly requested, or when no API URL is configured
 * (unless explicitly disabled with EXPO_PUBLIC_USE_MOCKS=false).
 */
export const USE_MOCKS: boolean =
  mocksFlag === "true" || (!apiUrl && mocksFlag !== "false");

/** Demo accounts are only exposed in dev builds or when mocks are enabled. */
export const DEMO_ENABLED: boolean = __DEV__ || USE_MOCKS;

export const API_URL: string = apiUrl || "http://localhost:3000/api";
