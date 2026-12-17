import { Router } from 'express';
import { z } from 'zod';
import Product from '../models/Product';
import { authenticate, requireAdmin } from '../middleware/auth';

const router = Router();
const productSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(2000),
  price: z.number().nonnegative(),
  category: z.string().trim().min(2).max(60),
  stock: z.number().int().nonnegative(),
  image: z.string().url(),
  featured: z.boolean().optional()
});

router.get('/', async (req, res, next) => {
  try {
    const { search, category, sort, featured } = req.query;
    const filter: any = {};
    if (typeof search === 'string' && search.trim()) {
      const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: escapedSearch, $options: 'i' };
    }
    if (typeof category === 'string' && category !== 'All') filter.category = category;
    if (featured === 'true') filter.featured = true;
    const sortOption: any = sort === 'price-asc' ? { price: 1 } : sort === 'price-desc' ? { price: -1 } : sort === 'name' ? { name: 1 } : { createdAt: -1 };
    res.json({ products: await Product.find(filter).sort(sortOption) });
  } catch (error) { next(error); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ product });
  } catch (error) { next(error); }
});

router.post('/', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const parsed = productSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid product', errors: parsed.error.flatten() });
    res.status(201).json({ product: await Product.create(parsed.data) });
  } catch (error) { next(error); }
});

router.put('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const parsed = productSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Invalid product', errors: parsed.error.flatten() });
    const product = await Product.findByIdAndUpdate(req.params.id, parsed.data, { new: true, runValidators: true });
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.json({ product });
  } catch (error) { next(error); }
});

router.delete('/:id', authenticate, requireAdmin, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });
    res.status(204).send();
  } catch (error) { next(error); }
});

export default router;
