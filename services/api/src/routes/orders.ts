import { Router } from 'express';
import { z } from 'zod';
import Cart from '../models/Cart';
import Order from '../models/Order';
import Product from '../models/Product';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.post('/', async (req: AuthRequest, res, next) => {
  try {
    const addressSchema = z.object({
      name: z.string().trim().min(2),
      address: z.string().trim().min(5),
      city: z.string().trim().min(2),
      postalCode: z.string().trim().min(3),
      country: z.string().trim().min(2)
    });
    const parsed = addressSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid shipping address', errors: parsed.error.flatten() });
    const cart = await Cart.findOne({ user: req.user!.id }).populate('items.product');
    if (!cart || cart.items.length === 0) return res.status(400).json({ message: 'Your cart is empty' });
    const items: any[] = [];
    let total = 0;
    for (const item of cart.items) {
      const product = item.product as any;
      if (!product || product.stock < item.quantity) return res.status(400).json({ message: 'A product in your cart is out of stock' });
      items.push({ product: product._id, name: product.name, price: product.price, quantity: item.quantity, image: product.image });
      total += product.price * item.quantity;
    }
    const order = await Order.create({ user: req.user!.id, items, shippingAddress: parsed.data, total });
    for (const item of cart.items) await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    cart.items = [];
    await cart.save();
    res.status(201).json({ order });
  } catch (error) { next(error); }
});

router.get('/my-orders', async (req: AuthRequest, res, next) => {
  try {
    res.json({ orders: await Order.find({ user: req.user!.id }).sort({ createdAt: -1 }) });
  } catch (error) { next(error); }
});

router.get('/', requireAdmin, async (_req, res, next) => {
  try {
    res.json({ orders: await Order.find().populate('user', 'name email').sort({ createdAt: -1 }) });
  } catch (error) { next(error); }
});

router.get('/:id', async (req: AuthRequest, res, next) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, user: req.user!.id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json({ order });
  } catch (error) { next(error); }
});

router.put('/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const parsed = z.object({ status: z.enum(['placed', 'processing', 'shipped', 'delivered', 'cancelled']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid order status' });
    const order = await Order.findByIdAndUpdate(req.params.id, parsed.data, { new: true }).populate('user', 'name email');
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json({ order });
  } catch (error) { next(error); }
});

export default router;
