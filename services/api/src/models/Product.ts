import { Schema, model, Document } from 'mongoose';

export interface IProduct extends Document {
  name: string;
  description: string;
  price: number;
  category: string;
  stock: number;
  image: string;
  featured: boolean;
}

const productSchema = new Schema<IProduct>({
  name: { type: String, required: true, trim: true, index: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  category: { type: String, required: true, trim: true, index: true },
  stock: { type: Number, required: true, min: 0, default: 0 },
  image: { type: String, required: true },
  featured: { type: Boolean, default: false }
}, { timestamps: true });

export default model<IProduct>('Product', productSchema);
