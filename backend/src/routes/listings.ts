import { Router, Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import cloudinary from '../config/cloudinary';
import { cloudinaryConfigured } from '../config/env';
import { supabase } from '../config/supabase';
import { AuthRequest, verifyToken } from '../middleware/auth';
import { validate, asyncHandler } from '../middleware/validate';
import { formatListing, sanitizeSearch, cloudinaryPublicId } from '../lib/format';

const router = Router();
const MAX_IMAGES = 8;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});

const idParam = z.object({ id: z.string().uuid() });
const farmerParam = z.object({ farmerId: z.string().uuid() });

const QUALITIES = ['A', 'B', 'C'] as const;

const listQuery = z.object({
  crop: z.string().optional(),
  quality: z.enum(QUALITIES).optional(),
  district: z.string().max(60).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  isAvailable: z.enum(['true', 'false']).optional(),
  sortBy: z.enum(['nearest', 'price_low', 'price_high', 'newest']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  offset: z.coerce.number().int().min(0).default(0),
});

const baseListing = z.object({
  crop: z.string().trim().min(1).max(80),
  variety: z.string().trim().max(80).optional(),
  quantity: z.number().int().positive().max(100_000_000),
  unit: z.string().trim().min(1).max(20).default('kg'),
  price: z.number().int().positive().max(1_000_000_000),
  pricePer: z.string().trim().min(1).max(20).default('kg'),
  quality: z.enum(QUALITIES),
  harvestDate: z.string().regex(/^\d{4}-\d{2}-\d{2}/, 'Expected an ISO date').optional(),
  description: z.string().trim().max(2000).optional(),
  district: z.string().trim().min(1).max(60).optional(),
  isAvailable: z.boolean().optional(),
});

const createSchema = baseListing;
const updateSchema = baseListing
  .partial()
  .extend({ unit: z.string().trim().min(1).max(20).optional(), pricePer: z.string().trim().min(1).max(20).optional() });

const SELECT = '*, users!farmer_id(*)';

// GET /listings
router.get(
  '/',
  validate(listQuery, 'query'),
  asyncHandler(async (req, res: Response) => {
    const { crop, quality, district, minPrice, maxPrice, isAvailable, sortBy, limit, offset } = req.query as any;

    let query = supabase
      .from('listings')
      .select(SELECT)
      .eq('is_available', isAvailable === 'false' ? false : true);

    const term = crop ? sanitizeSearch(crop) : '';
    if (term) query = query.or(`crop.ilike.%${term}%,variety.ilike.%${term}%`);
    if (quality) query = query.eq('quality', quality);
    if (district) query = query.eq('district', district);
    if (minPrice !== undefined) query = query.gte('price', minPrice);
    if (maxPrice !== undefined) query = query.lte('price', maxPrice);

    // 'nearest' needs geo queries; until then it falls back to newest first.
    if (sortBy === 'price_low') query = query.order('price', { ascending: true });
    else if (sortBy === 'price_high') query = query.order('price', { ascending: false });
    else query = query.order('created_at', { ascending: false });

    const { data: listings, error } = await query.range(offset, offset + limit - 1);
    if (error) throw error;

    return res.json((listings || []).map((l: any) => formatListing(l, l.users)));
  })
);

// GET /listings/trending  (must stay above /:id)
router.get(
  '/trending',
  asyncHandler(async (_req, res: Response) => {
    const { data, error } = await supabase.rpc('get_trending_crops');
    if (error) throw error;
    return res.json(data || []);
  })
);

// GET /listings/farmer/:farmerId  (must stay above /:id)
router.get(
  '/farmer/:farmerId',
  validate(farmerParam, 'params'),
  asyncHandler(async (req, res: Response) => {
    const { data: listings, error } = await supabase
      .from('listings')
      .select(SELECT)
      .eq('farmer_id', req.params.farmerId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return res.json((listings || []).map((l: any) => formatListing(l, l.users)));
  })
);

// GET /listings/:id
router.get(
  '/:id',
  validate(idParam, 'params'),
  asyncHandler(async (req, res: Response) => {
    const { id } = req.params;

    const { data: listing } = await supabase.from('listings').select(SELECT).eq('id', id).maybeSingle();
    if (!listing) return res.status(404).json({ error: 'Listing not found' });

    // Atomic increment in SQL; a failure here must not fail the read.
    supabase.rpc('increment_listing_views', { row_id: id }).then(
      () => undefined,
      () => undefined
    );

    return res.json(formatListing(listing, (listing as any).users));
  })
);

// POST /listings
router.post(
  '/',
  verifyToken,
  validate(createSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const b = req.body;

    const { data: me } = await supabase
      .from('users')
      .select('role, district, lat, lng')
      .eq('id', req.userId)
      .maybeSingle();
    if (!me) return res.status(401).json({ error: 'User no longer exists' });
    if (me.role !== 'farmer') return res.status(403).json({ error: 'Only farmers can create listings' });

    const { data: listing, error } = await supabase
      .from('listings')
      .insert([
        {
          farmer_id: req.userId,
          crop: b.crop,
          variety: b.variety,
          quantity: b.quantity,
          unit: b.unit,
          price: b.price,
          price_per: b.pricePer,
          quality: b.quality,
          harvest_date: b.harvestDate,
          description: b.description,
          district: b.district || me.district || 'Kampala',
          state: 'Uganda',
          lat: me.lat ?? 0.3476,
          lng: me.lng ?? 32.5825,
          is_available: true,
        },
      ])
      .select(SELECT)
      .single();
    if (error) throw error;

    return res.status(201).json(formatListing(listing, (listing as any).users));
  })
);

// PUT /listings/:id
router.put(
  '/:id',
  verifyToken,
  validate(idParam, 'params'),
  validate(updateSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const b = req.body;

    const { data: listing } = await supabase.from('listings').select('farmer_id').eq('id', id).maybeSingle();
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.farmer_id !== req.userId) return res.status(403).json({ error: 'Not authorized' });

    // Explicit whitelist: farmer_id, views, images etc. can never be set by the client.
    const updates: Record<string, unknown> = {};
    if (b.crop !== undefined) updates.crop = b.crop;
    if (b.variety !== undefined) updates.variety = b.variety;
    if (b.quantity !== undefined) updates.quantity = b.quantity;
    if (b.unit !== undefined) updates.unit = b.unit;
    if (b.price !== undefined) updates.price = b.price;
    if (b.pricePer !== undefined) updates.price_per = b.pricePer;
    if (b.quality !== undefined) updates.quality = b.quality;
    if (b.harvestDate !== undefined) updates.harvest_date = b.harvestDate;
    if (b.description !== undefined) updates.description = b.description;
    if (b.district !== undefined) updates.district = b.district;
    if (b.isAvailable !== undefined) updates.is_available = b.isAvailable;

    if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No fields to update' });

    const { data: updated, error } = await supabase
      .from('listings')
      .update(updates)
      .eq('id', id)
      .select(SELECT)
      .single();
    if (error) throw error;

    return res.json(formatListing(updated, (updated as any).users));
  })
);

// DELETE /listings/:id
router.delete(
  '/:id',
  verifyToken,
  validate(idParam, 'params'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    const { data: listing } = await supabase
      .from('listings')
      .select('farmer_id, images')
      .eq('id', id)
      .maybeSingle();
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.farmer_id !== req.userId) return res.status(403).json({ error: 'Not authorized' });

    const { error } = await supabase.from('listings').delete().eq('id', id);
    if (error) throw error;

    // Best-effort cleanup of the hosted images.
    if (cloudinaryConfigured) {
      for (const url of listing.images || []) {
        const publicId = cloudinaryPublicId(url);
        if (publicId) cloudinary.uploader.destroy(publicId).catch(() => undefined);
      }
    }

    return res.json({ message: 'Listing deleted' });
  })
);

// POST /listings/:id/image
router.post(
  '/:id/image',
  verifyToken,
  validate(idParam, 'params'),
  upload.single('image'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    if (!cloudinaryConfigured) return res.status(503).json({ error: 'Image uploads are not configured' });
    if (!req.file) return res.status(400).json({ error: 'No valid image provided (jpeg, png or webp, max 5MB)' });

    const { data: listing } = await supabase
      .from('listings')
      .select('farmer_id, images')
      .eq('id', id)
      .maybeSingle();
    if (!listing) return res.status(404).json({ error: 'Listing not found' });
    if (listing.farmer_id !== req.userId) return res.status(403).json({ error: 'Not authorized' });
    if ((listing.images || []).length >= MAX_IMAGES) {
      return res.status(400).json({ error: `A listing can have at most ${MAX_IMAGES} images` });
    }

    const result: any = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ resource_type: 'image', folder: 'agriconnect-listings' }, (err, r) =>
          err ? reject(err) : resolve(r)
        )
        .end(req.file!.buffer);
    });

    const { data: updated, error } = await supabase
      .from('listings')
      .update({ images: [...(listing.images || []), result.secure_url] })
      .eq('id', id)
      .select(SELECT)
      .single();
    if (error) throw error;

    return res.json(formatListing(updated, (updated as any).users));
  })
);

export default router;
