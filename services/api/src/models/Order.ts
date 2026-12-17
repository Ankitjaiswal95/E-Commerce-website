import { Schema, model, Document, Types } from 'mongoose';

export interface IOrderItem {
  product: Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
  image: string;
}

export interface IOrder extends Document {
  user: Types.ObjectId;
  items: IOrderItem[];
  shippingAddress: { name: string; address: string; city: string; postalCode: string; country: string };
  paymentStatus: 'pending' | 'paid';
  status: 'placed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  total: number;
}

const orderSchema = new Schema<IOrder>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: [{
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    image: { type: String, required: true }
  }],
  shippingAddress: {
    name: { type: String, required: true }, address: { type: String, required: true },
    city: { type: String, required: true }, postalCode: { type: String, required: true },
    country: { type: String, required: true }
  },
  paymentStatus: { type: String, enum: ['pending', 'paid'], default: 'paid' },
  status: { type: String, enum: ['placed', 'processing', 'shipped', 'delivered', 'cancelled'], default: 'placed', index: true },
  total: { type: Number, required: true, min: 0 }
}, { timestamps: true });

export default model<IOrder>('Order', orderSchema);
