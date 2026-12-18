import mongoose from 'mongoose';

const integerValidator = (fieldName) => ({
  validator: Number.isInteger,
  message: `${fieldName} must be an integer`,
});

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Category is required'],
    },
    costPrice: {
      type: Number,
      required: [true, 'Cost price is required'],
      min: [0, 'costPrice must be >= 0'],
      validate: integerValidator('costPrice'),
    },
    sellPrice: {
      type: Number,
      required: [true, 'Sell price is required'],
      min: [0, 'sellPrice must be >= 0'],
      validate: integerValidator('sellPrice'),
    },
    stockQty: {
      type: Number,
      default: 0,
      min: [0, 'stockQty must be >= 0'],
      validate: integerValidator('stockQty'),
    },
    lowStockThreshold: {
      type: Number,
      default: 0,
      min: [0, 'lowStockThreshold must be >= 0'],
      validate: integerValidator('lowStockThreshold'),
    },
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Product = mongoose.model('Product', productSchema);

export default Product;
