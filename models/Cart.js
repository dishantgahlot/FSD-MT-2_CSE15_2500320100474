const mongoose = require('mongoose');

const cartSchema = new mongoose.Schema({
  userName: {
    type: String,
    required: [true, 'userName is required'],
    trim: true,
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: [true, 'productId is required'],
  },
  quantity: {
    type: Number,
    required: [true, 'quantity is required'],
    validate: {
      validator: (value) => typeof value === 'number' && !Number.isNaN(value) && value > 0,
      message: 'quantity must be greater than zero',
    },
  },
  addedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Cart', cartSchema);
