import { User } from "../types";
import { DEMO_ACCOUNTS, DEMO_TOKEN, findDemoAccount } from "../constants/demoCredentials";
import { apiClient } from "./client";
import { USE_MOCKS } from "../config";

// Simulate network delay for realistic demo feel
const delay = (ms = 400) => new Promise<void>((res) => setTimeout(res, ms));

const mockUsersApi = {
  getCurrentUser: async (): Promise<User> => {
    await delay();
    return DEMO_ACCOUNTS[0].user;
  },

  login: async (
    emailOrPhone: string,
    password: string,
    _role?: "farmer" | "buyer",
  ): Promise<{ user: User; token: string }> => {
    await delay(600);
    const account = findDemoAccount(emailOrPhone, password);
    if (account) {
      return { user: account.user, token: DEMO_TOKEN };
    }
    throw new Error("Invalid credentials");
  },

  register: async (data: {
    name: string;
    phone: string;
    password: string;
    role: "farmer" | "buyer";
    district: string;
  }): Promise<{ user: User; token: string }> => {
    await delay(800);
    const newUser: User = {
      id: `user-${Date.now()}`,
      name: data.name,
      phone: data.phone,
      role: data.role,
      location: {
        lat: 0.3476,
        lng: 32.5825,
        address: data.district,
        district: data.district,
        state: "Central Region",
      },
      rating: 0,
      totalSales: 0,
      joinedDate: new Date().toISOString(),
      isVerified: false,
    };
    return { user: newUser, token: DEMO_TOKEN };
  },

  updateProfile: async (data: Partial<User>): Promise<User> => {
    await delay();
    return { ...DEMO_ACCOUNTS[0].user, ...data };
  },

  getDistricts: async (): Promise<string[]> => {
    await delay(200);
    return [
      "Kampala", "Wakiso", "Mukono", "Jinja", "Mbale", "Gulu",
      "Lira", "Mbarara", "Kasese", "Fort Portal", "Soroti", "Arua",
      "Masaka", "Entebbe", "Kabale", "Hoima", "Tororo", "Iganga",
    ];
  },
};

const realUsersApi: typeof mockUsersApi = {
  getCurrentUser: async () => {
    const { data } = await apiClient.get<User>("/users/me");
    return data;
  },
  login: async (phone: string, password: string) => {
    const { data } = await apiClient.post<{ user: User; token: string }>(
      "/auth/login",
      { phone: phone.trim(), password },
    );
    return data;
  },
  register: async (payload) => {
    const { data } = await apiClient.post<{ user: User; token: string }>(
      "/auth/register",
      payload,
    );
    return data;
  },
  updateProfile: async (payload: Partial<User>) => {
    const { data } = await apiClient.put<User>("/users/me", {
      name: payload.name,
      avatar_url: payload.avatar,
      district: payload.location?.district,
      address: payload.location?.address,
      lat: payload.location?.lat,
      lng: payload.location?.lng,
    });
    return data;
  },
  getDistricts: async () => {
    const { data } = await apiClient.get<string[]>("/users/districts");
    return data;
  },
};

export const usersApi = USE_MOCKS ? mockUsersApi : realUsersApi;
