import { useQuery } from "@tanstack/react-query";
import { listingsApi } from "../api/listings";
import { useFilterStore } from "../stores/useFilterStore";
import { useAuthStore } from "../stores/useAuthStore";

export const useListings = () => {
  const crop = useFilterStore((s) => s.crop);
  const minPrice = useFilterStore((s) => s.minPrice);
  const maxPrice = useFilterStore((s) => s.maxPrice);
  const quality = useFilterStore((s) => s.quality);
  const sortBy = useFilterStore((s) => s.sortBy);
  const district = useFilterStore((s) => s.district);
  const filters = { crop, minPrice, maxPrice, quality, sortBy, district };

  return useQuery({
    queryKey: ["listings", filters],
    queryFn: () => listingsApi.getAll(filters),
    staleTime: 1000 * 60 * 2,
  });
};

export const useListingDetail = (id: string) => {
  return useQuery({
    queryKey: ["listing", id],
    queryFn: () => listingsApi.getById(id),
    enabled: !!id,
  });
};

export const useFarmerListings = (farmerId?: string) => {
  const user = useAuthStore((s) => s.user);
  const id = farmerId || user?.id || "";

  return useQuery({
    queryKey: ["farmerListings", id],
    queryFn: () => listingsApi.getByFarmer(id),
    enabled: !!id,
  });
};

export const useTrendingCrops = () => {
  return useQuery({
    queryKey: ["trendingCrops"],
    queryFn: () => listingsApi.getTrendingCrops(),
    staleTime: 1000 * 60 * 10,
  });
};
