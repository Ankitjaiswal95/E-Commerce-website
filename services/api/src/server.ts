import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth';
import productRoutes from './routes/products';
import cartRoutes from './routes/cart';
import orderRoutes from './routes/orders';
import adminRoutes from './routes/admin';
import User from './models/User';
import Product from './models/Product';
import Cart from './models/Cart';
import Order from './models/Order';
import { getJwtSecret } from './config/jwt';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'mern-ecommerce-api' }));
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);

app.use((_req, res) => res.status(404).json({ message: 'API route not found' }));
app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (error?.name === 'CastError') return res.status(400).json({ message: 'Invalid identifier' });
  console.error(error);
  res.status(error.status || 500).json({ message: error.message || 'Internal server error' });
});

async function start() {
  getJwtSecret();
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mern-ecommerce';
  await mongoose.connect(uri);
  // Initialize Mongoose collections and indexes from the model schemas; this
  // is the MongoDB schema setup path (there is no SQL migration layer).
  await Promise.all([User.init(), Product.init(), Cart.init(), Order.init()]);
  const port = Number(process.env.PORT || 5000);
  app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
}

start().catch(error => {
  console.error('Unable to start API', error);
  process.exit(1);
});

export default app;
