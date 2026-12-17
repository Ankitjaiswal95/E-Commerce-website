import { Router } from 'express';
import { z } from 'zod';
import Cart from '../models/Cart';
import Product from '../models/Product';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();
router.use(authenticate);

router.get('/', async (req: AuthRequest, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user!.id }).populate('items.product');
    res.json({ cart: cart?.items || [] });
  } catch (error) { next(error); }
});

router.post(['/', '/items'], async (req: AuthRequest, res, next) => {
  try {
    const parsed = z.object({ productId: z.string().length(24), quantity: z.number().int().positive().max(99).default(1) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid cart item' });
    const product = await Product.findById(parsed.data.productId);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (parsed.data.quantity > product.stock) return res.status(400).json({ message: 'Requested quantity exceeds available stock' });
    let cart = await Cart.findOne({ user: req.user!.id });
    if (!cart) cart = await Cart.create({ user: req.user!.id, items: [] });
    const existing = cart.items.find(item => item.product.toString() === parsed.data.productId);
    if (existing) existing.quantity = Math.min(existing.quantity + parsed.data.quantity, product.stock);
    else cart.items.push({ product: product._id, quantity: parsed.data.quantity });
    await cart.save();
    await cart.populate('items.product');
    res.status(200).json({ cart: cart.items });
  } catch (error) { next(error); }
});

router.put(['/:itemId', '/items/:itemId'], async (req: AuthRequest, res, next) => {
  try {
    const parsed = z.object({ quantity: z.number().int().positive().max(99) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid quantity' });
    const cart = await Cart.findOne({ user: req.user!.id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });
    const item = cart.items.find(value => value.product.toString() === req.params.itemId);
    if (!item) return res.status(404).json({ message: 'Cart item not found' });
    const product = await Product.findById(item.product);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    if (parsed.data.quantity > product.stock) return res.status(400).json({ message: 'Requested quantity exceeds available stock' });
    item.quantity = parsed.data.quantity;
    await cart.save();
    await cart.populate('items.product');
    res.json({ cart: cart.items });
  } catch (error) { next(error); }
});

router.delete(['/:itemId', '/items/:itemId'], async (req: AuthRequest, res, next) => {
  try {
    const cart = await Cart.findOne({ user: req.user!.id });
    if (!cart) return res.status(404).json({ message: 'Cart not found' });
    cart.items = cart.items.filter(item => item.product.toString() !== req.params.itemId);
    await cart.save();
    await cart.populate('items.product');
    res.json({ cart: cart.items });
  } catch (error) { next(error); }
});

export default router;
