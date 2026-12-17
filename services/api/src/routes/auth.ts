import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User';
import { authenticate, AuthRequest } from '../middleware/auth';
import { getJwtSecret } from '../config/jwt';

const router = Router();
const credentials = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().email().transform(v => v.toLowerCase()),
  password: z.string().min(6).max(128)
});

router.post('/register', async (req, res, next) => {
  try {
    const parsed = credentials.extend({ name: z.string().trim().min(2).max(80) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid registration details', errors: parsed.error.flatten() });
    if (await User.findOne({ email: parsed.data.email })) return res.status(409).json({ message: 'Email is already registered' });
    const user = await User.create({ ...parsed.data, password: await bcrypt.hash(parsed.data.password, 12) });
    res.status(201).json(createSession(user));
  } catch (error) { next(error); }
});

router.post('/login', async (req, res, next) => {
  try {
    const parsed = credentials.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid login details' });
    const user = await User.findOne({ email: parsed.data.email }).select('+password');
    if (!user || !(await bcrypt.compare(parsed.data.password, user.password))) return res.status(401).json({ message: 'Invalid email or password' });
    res.json(createSession(user));
  } catch (error) { next(error); }
});

router.get(['/profile', '/me'], authenticate, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

function createSession(user: any) {
  const token = jwt.sign({ id: user.id }, getJwtSecret(), { expiresIn: '7d' });
  return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
}

export default router;
