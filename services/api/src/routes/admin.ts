import { Router } from 'express';
import { z } from 'zod';
import User from '../models/User';
import Product from '../models/Product';
import Order from '../models/Order';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();
router.use(authenticate, requireAdmin);

router.get('/stats', async (_req, res, next) => {
  try {
    const [products, users, orders, sales] = await Promise.all([
      Product.countDocuments(),
      User.countDocuments(),
      Order.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$total' } } }
      ])
    ]);
    res.json({ stats: { products, users, orders, sales: sales[0]?.total || 0 } });
  } catch (error) { next(error); }
});

router.get('/users', async (_req, res, next) => {
  try { res.json({ users: await User.find().select('-password').sort({ createdAt: -1 }) }); }
  catch (error) { next(error); }
});

router.put('/users/:id', async (req, res, next) => {
  try {
    const parsed = z.object({ role: z.enum(['customer', 'admin']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid role' });
    const user = await User.findByIdAndUpdate(req.params.id, parsed.data, { new: true }).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ user });
  } catch (error) { next(error); }
});

router.delete('/users/:id', async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.status(204).send();
  } catch (error) { next(error); }
});

router.get('/orders', async (_req, res, next) => {
  try { res.json({ orders: await Order.find().populate('user', 'name email').sort({ createdAt: -1 }) }); }
  catch (error) { next(error); }
});

router.put('/orders/:id/status', async (req, res, next) => {
  try {
    const parsed = z.object({ status: z.enum(['placed', 'processing', 'shipped', 'delivered', 'cancelled']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid order status' });
    const order = await Order.findByIdAndUpdate(req.params.id, parsed.data, { new: true }).populate('user', 'name email');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json({ order });
  } catch (error) { next(error); }
});

export default router;
