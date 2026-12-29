import { Router, Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import cloudinary from '../config/cloudinary';
import { cloudinaryConfigured } from '../config/env';
import { supabase } from '../config/supabase';
import { AuthRequest, verifyToken } from '../middleware/auth';
import { validate, asyncHandler } from '../middleware/validate';
import { formatUser, formatPublicUser } from '../lib/format';

const router = Router();

const UGANDA_DISTRICTS = [
  'Kampala', 'Wakiso', 'Mukono', 'Jinja', 'Masaka', 'Mbarara', 'Gulu', 'Lira',
  'Fort Portal', 'Kabale', 'Soroti', 'Arua', 'Mbale', 'Entebbe', 'Kasese',
  'Hoima', 'Rukungiri', 'Iganga', 'Bushenyi', 'Kotido',
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    cb(null, ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)),
});

const updateSchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    avatar_url: z.string().url().max(500).startsWith('https://'),
    district: z.string().trim().min(1).max(60),
    address: z.string().trim().min(1).max(200),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  })
  .partial();

const idParam = z.object({ id: z.string().uuid() });

// GET /users/districts
router.get('/districts', (_req, res) => res.json(UGANDA_DISTRICTS));

// GET /users/me
router.get(
  '/me',
  verifyToken,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { data: user } = await supabase.from('users').select('*').eq('id', req.userId).maybeSingle();
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(formatUser(user));
  })
);

// PUT /users/me
router.put(
  '/me',
  verifyToken,
  validate(updateSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    if (Object.keys(req.body).length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }
    const { data: user, error } = await supabase
      .from('users')
      .update(req.body)
      .eq('id', req.userId)
      .select('*')
      .single();
    if (error || !user) return res.status(400).json({ error: 'Failed to update user' });
    return res.json(formatUser(user));
  })
);

// POST /users/me/avatar
router.post(
  '/me/avatar',
  verifyToken,
  upload.single('image'),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    if (!cloudinaryConfigured) return res.status(503).json({ error: 'Image uploads are not configured' });
    if (!req.file) return res.status(400).json({ error: 'No valid image provided (jpeg, png or webp, max 5MB)' });

    const result: any = await new Promise((resolve, reject) => {
      cloudinary.uploader
        .upload_stream({ resource_type: 'image', folder: 'agriconnect-avatars' }, (err, r) =>
          err ? reject(err) : resolve(r)
        )
        .end(req.file!.buffer);
    });

    const { data: user, error } = await supabase
      .from('users')
      .update({ avatar_url: result.secure_url })
      .eq('id', req.userId)
      .select('*')
      .single();
    if (error) throw error;
    return res.json(formatUser(user));
  })
);

// DELETE /users/me  (listings cascade; conversations are kept for the other party)
router.delete(
  '/me',
  verifyToken,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { error } = await supabase.from('users').delete().eq('id', req.userId);
    if (error) throw error;
    return res.json({ message: 'Account deleted' });
  })
);

// GET /users/:id  (public profile, no phone number)
router.get(
  '/:id',
  validate(idParam, 'params'),
  asyncHandler(async (req, res: Response) => {
    const { data: user } = await supabase.from('users').select('*').eq('id', req.params.id).maybeSingle();
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(formatPublicUser(user));
  })
);

export default router;
