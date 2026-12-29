import { CropListing, FilterState } from "../types";
import { MOCK_LISTINGS, MOCK_TRENDING_CROPS } from "../constants/mockData";
import { apiClient } from "./client";
import { USE_MOCKS } from "../config";

const delay = (ms = 400) => new Promise<void>((res) => setTimeout(res, ms));

const mockListingsApi = {
  getAll: async (filters?: Partial<FilterState>): Promise<CropListing[]> => {
    await delay();
    let results = [...MOCK_LISTINGS];

    if (filters?.crop) {
      results = results.filter((l) =>
        l.crop.toLowerCase().includes(filters.crop!.toLowerCase()),
      );
    }
    if (filters?.quality) {
      results = results.filter((l) => l.quality === filters.quality);
    }
    if (filters?.minPrice != null) {
      results = results.filter((l) => l.price >= filters.minPrice!);
    }
    if (filters?.maxPrice != null) {
      results = results.filter((l) => l.price <= filters.maxPrice!);
    }
    if (filters?.district) {
      results = results.filter((l) =>
        l.location.district
          .toLowerCase()
          .includes(filters.district!.toLowerCase()),
      );
    }
    if (filters?.isAvailable !== undefined) {
      results = results.filter((l) => l.isAvailable === filters.isAvailable);
    }

    if (filters?.sortBy === "price_low") {
      results.sort((a, b) => a.price - b.price);
    } else if (filters?.sortBy === "price_high") {
      results.sort((a, b) => b.price - a.price);
    } else if (filters?.sortBy === "newest") {
      results.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }

    return results;
  },

  getById: async (id: string): Promise<CropListing | null> => {
    await delay(300);
    return MOCK_LISTINGS.find((l) => l.id === id) || null;
  },

  getByFarmer: async (farmerId: string): Promise<CropListing[]> => {
    await delay();
    return MOCK_LISTINGS.filter((l) => l.farmerId === farmerId);
  },

  create: async (data: Partial<CropListing>): Promise<CropListing> => {
    await delay(600);
    const newListing: CropListing = {
      id: `listing-${Date.now()}`,
      farmerId: data.farmerId || "demo-farmer-001",
      farmer: data.farmer || {
        id: "demo-farmer-001",
        name: "John Ssekandi",
        rating: 4.7,
        isVerified: true,
        location: { lat: 0.3476, lng: 32.5825, district: "Kampala" },
      },
      crop: data.crop || "",
      variety: data.variety || "",
      quantity: data.quantity || 0,
      unit: data.unit || "kg",
      price: data.price || 0,
      pricePer: data.pricePer || "kg",
      quality: data.quality || "A",
      harvestDate: data.harvestDate || new Date().toISOString(),
      images: data.images || [],
      description: data.description || "",
      location: data.location || {
        lat: 0.3476,
        lng: 32.5825,
        district: "Kampala",
        state: "Central Region",
      },
      isAvailable: true,
      createdAt: new Date().toISOString(),
      views: 0,
    };
    MOCK_LISTINGS.unshift(newListing);
    return newListing;
  },

  getTrendingCrops: async (): Promise<{ crop: string; count: number }[]> => {
    await delay(200);
    return MOCK_TRENDING_CROPS;
  },
};

const realListingsApi: typeof mockListingsApi & {
  uploadImage: (id: string, uri: string) => Promise<CropListing>;
} = {
  getAll: async (filters?: Partial<FilterState>) => {
    const params: Record<string, string | number | boolean> = {};
    if (filters?.crop) params.crop = filters.crop;
    if (filters?.quality) params.quality = filters.quality;
    if (filters?.district) params.district = filters.district;
    if (filters?.minPrice != null) params.minPrice = filters.minPrice;
    if (filters?.maxPrice != null) params.maxPrice = filters.maxPrice;
    if (filters?.isAvailable !== undefined) params.isAvailable = filters.isAvailable;
    if (filters?.sortBy) params.sortBy = filters.sortBy;
    const { data } = await apiClient.get<CropListing[]>("/listings", { params });
    return data;
  },
  getById: async (id: string) => {
    try {
      const { data } = await apiClient.get<CropListing>(`/listings/${id}`);
      return data;
    } catch (e: any) {
      if (e?.response?.status === 404) return null;
      throw e;
    }
  },
  getByFarmer: async (farmerId: string) => {
    const { data } = await apiClient.get<CropListing[]>(`/listings/farmer/${farmerId}`);
    return data;
  },
  create: async (payload: Partial<CropListing>) => {
    const { data } = await apiClient.post<CropListing>("/listings", {
      crop: payload.crop,
      variety: payload.variety,
      quantity: payload.quantity,
      unit: payload.unit,
      price: payload.price,
      pricePer: payload.pricePer,
      quality: payload.quality,
      harvestDate: payload.harvestDate,
      description: payload.description,
      district: payload.location?.district,
    });
    return data;
  },
  getTrendingCrops: async () => {
    const { data } = await apiClient.get<{ crop: string; count: number }[]>(
      "/listings/trending",
    );
    return data;
  },
  uploadImage: async (id: string, uri: string) => {
    const form = new FormData();
    const name = uri.split("/").pop() || "photo.jpg";
    const ext = name.split(".").pop()?.toLowerCase();
    const type = ext === "png" ? "image/png" : "image/jpeg";
    form.append("image", { uri, name, type } as any);
    const { data } = await apiClient.post<CropListing>(
      `/listings/${id}/image`,
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return data;
  },
};

export const listingsApi = USE_MOCKS
  ? {
      ...mockListingsApi,
      uploadImage: async (_id: string, _uri: string): Promise<CropListing | null> => null,
    }
  : realListingsApi;
