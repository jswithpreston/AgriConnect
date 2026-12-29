export const formatUser = (user: any) => ({
  id: user.id,
  name: user.name,
  phone: user.phone,
  role: user.role,
  avatar: user.avatar_url,
  location: {
    lat: user.lat,
    lng: user.lng,
    address: user.address,
    district: user.district,
    state: user.state,
  },
  rating: user.rating,
  totalSales: user.total_sales,
  joinedDate: user.joined_date,
  isVerified: user.is_verified,
});

/** Public profile: never exposes phone number or password hash. */
export const formatPublicUser = (user: any) => {
  const { phone: _phone, ...rest } = formatUser(user);
  return rest;
};

export const formatListing = (listing: any, farmer: any) => ({
  id: listing.id,
  farmerId: listing.farmer_id,
  farmer: farmer && {
    id: farmer.id,
    name: farmer.name,
    avatar: farmer.avatar_url,
    rating: farmer.rating,
    isVerified: farmer.is_verified,
    location: {
      lat: farmer.lat,
      lng: farmer.lng,
      district: farmer.district,
    },
  },
  crop: listing.crop,
  variety: listing.variety,
  quantity: listing.quantity,
  unit: listing.unit,
  price: listing.price,
  pricePer: listing.price_per,
  quality: listing.quality,
  harvestDate: listing.harvest_date,
  images: listing.images || [],
  description: listing.description,
  location: {
    lat: listing.lat,
    lng: listing.lng,
    district: listing.district,
    state: listing.state,
  },
  isAvailable: listing.is_available,
  createdAt: listing.created_at,
  views: listing.views,
});

/** Strips characters that have meaning inside a PostgREST filter expression. */
export const sanitizeSearch = (value: string) =>
  value.replace(/[^\p{L}\p{N} '\-]/gu, '').trim().slice(0, 60);

/** Extracts the Cloudinary public_id from a secure_url, or null if it isn't one. */
export const cloudinaryPublicId = (url: string): string | null => {
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+$/);
  return match ? match[1] : null;
};
