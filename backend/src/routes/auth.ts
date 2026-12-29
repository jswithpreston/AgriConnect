import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { supabase } from '../config/supabase';
import { generateToken, AuthRequest, verifyToken } from '../middleware/auth';
import { validate, asyncHandler } from '../middleware/validate';
import { formatUser } from '../lib/format';

const router = Router();
const BCRYPT_COST = 12;

const phone = z
  .string()
  .trim()
  .transform((p) => p.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(/^\+?[0-9]{9,15}$/, 'Invalid phone number'));

const password = z.string().min(8, 'Password must be at least 8 characters').max(72);

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone,
  password,
  role: z.enum(['farmer', 'buyer']),
  district: z.string().trim().min(1).max(60),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

const loginSchema = z.object({ phone, password: z.string().min(1).max(72) });

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: password,
});

// POST /auth/register
router.post(
  '/register',
  validate(registerSchema),
  asyncHandler(async (req, res: Response) => {
    const { name, phone, password, role, district, lat, lng } = req.body;
    const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

    const { data: user, error } = await supabase
      .from('users')
      .insert([
        {
          name,
          phone,
          password_hash: passwordHash,
          role,
          district,
          state: 'Uganda',
          // Falls back to central Kampala until the user shares a real location.
          lat: lat ?? 0.3476,
          lng: lng ?? 32.5825,
          address: district,
          rating: 0,
          total_sales: 0,
          is_verified: false,
        },
      ])
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return res.status(409).json({ error: 'Phone number already registered' });
      }
      throw error;
    }

    return res.status(201).json({ user: formatUser(user), token: generateToken(user.id) });
  })
);

// POST /auth/login
router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res: Response) => {
    const { phone, password } = req.body;

    const { data: user } = await supabase.from('users').select('*').eq('phone', phone).maybeSingle();

    // Compare against a dummy hash when the user is missing so timing doesn't reveal accounts.
    const hash = user?.password_hash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi';
    const ok = await bcrypt.compare(password, hash);
    if (!user || !ok) {
      return res.status(401).json({ error: 'Invalid phone or password' });
    }

    return res.json({ user: formatUser(user), token: generateToken(user.id) });
  })
);

// GET /auth/me
router.get(
  '/me',
  verifyToken,
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { data: user } = await supabase.from('users').select('*').eq('id', req.userId).maybeSingle();
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(formatUser(user));
  })
);

// POST /auth/change-password
router.post(
  '/change-password',
  verifyToken,
  validate(changePasswordSchema),
  asyncHandler(async (req: AuthRequest, res: Response) => {
    const { currentPassword, newPassword } = req.body;
    const { data: user } = await supabase
      .from('users')
      .select('password_hash')
      .eq('id', req.userId)
      .maybeSingle();
    if (!user) return res.status(404).json({ error: 'User not found' });

    if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    const { error } = await supabase
      .from('users')
      .update({ password_hash: await bcrypt.hash(newPassword, BCRYPT_COST) })
      .eq('id', req.userId);
    if (error) throw error;

    return res.json({ message: 'Password updated' });
  })
);

export default router;
