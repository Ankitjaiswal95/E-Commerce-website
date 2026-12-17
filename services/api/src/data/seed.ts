import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User';
import Product from '../models/Product';

const products = [
  { name: 'Arc Wireless Headphones', description: 'Immersive over-ear wireless headphones with active noise cancellation and all-day comfort.', price: 10789, category: 'Electronics', stock: 24, image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900&auto=format&fit=crop', featured: true },
  { name: 'Linen Weekender', description: 'A spacious structured travel bag crafted from durable linen blend fabric with leather details.', price: 7387, category: 'Travel', stock: 18, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&auto=format&fit=crop', featured: true },
  { name: 'Sage Ceramic Table Lamp', description: 'A warm ambient table lamp with a tactile sage ceramic base and woven shade.', price: 5354, category: 'Home', stock: 31, image: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900&auto=format&fit=crop', featured: true },
  { name: 'Performance Running Shoes', description: 'Lightweight daily trainers with responsive cushioning and breathable engineered mesh.', price: 9794, category: 'Fitness', stock: 42, image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900&auto=format&fit=crop', featured: true },
  { name: 'Everyday Leather Watch', description: 'A minimal wristwatch with a brushed stainless case and supple full-grain leather strap.', price: 12367, category: 'Accessories', stock: 20, image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900&auto=format&fit=crop', featured: false },
  { name: 'Portable Bluetooth Speaker', description: 'A compact water-resistant speaker with rich 360-degree sound and 16-hour battery life.', price: 6639, category: 'Electronics', stock: 36, image: 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900&auto=format&fit=crop', featured: false },
  { name: 'Stoneware Coffee Set', description: 'Hand-finished ceramic coffee set with two cups and a matching pour-over dripper.', price: 4316, category: 'Home', stock: 27, image: 'https://images.unsplash.com/photo-1517256673644-36ad11246d21?w=900&auto=format&fit=crop', featured: false },
  { name: 'Classic Canvas Backpack', description: 'A versatile everyday backpack with padded storage and reinforced canvas construction.', price: 5976, category: 'Travel', stock: 29, image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900&auto=format&fit=crop', featured: false }
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/mern-ecommerce');
  await Promise.all([
    User.updateOne(
      { email: 'admin@shop.local' },
      { $setOnInsert: { name: 'Store Admin', email: 'admin@shop.local', password: await bcrypt.hash('admin123', 12), role: 'admin' } },
      { upsert: true }
    ),
    User.updateOne(
      { email: 'customer@shop.local' },
      { $setOnInsert: { name: 'Demo Customer', email: 'customer@shop.local', password: await bcrypt.hash('customer123', 12), role: 'customer' } },
      { upsert: true }
    ),
    ...products.map(product => Product.updateOne(
      { name: product.name },
      { $set: product },
      { upsert: true }
    ))
  ]);
  console.log('Demo accounts and products added without replacing existing data.');
  await mongoose.disconnect();
}

seed().catch(error => { console.error(error); process.exit(1); });
