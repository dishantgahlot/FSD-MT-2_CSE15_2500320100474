const Cart = require('../models/Cart');
const Product = require('../models/Product');
const { AppError, ensureValidObjectId } = require('../middleware/errorHandler');

/**
 * Validate that quantity is a positive number.
 */
const parsePositiveQuantity = (quantity) => {
  if (typeof quantity !== 'number' || Number.isNaN(quantity) || quantity <= 0) {
    throw new AppError('quantity must be greater than zero', 400);
  }
  return quantity;
};

/**
 * POST /api/cart - Add a product to cart.
 */
const addToCart = async (req, res, next) => {
  try {
    const { userName, productId, quantity } = req.body;

    if (!userName || typeof userName !== 'string' || !userName.trim()) {
      throw new AppError('userName is required', 400);
    }
    if (!productId) {
      throw new AppError('productId is required', 400);
    }
    ensureValidObjectId(productId, 'productId');
    parsePositiveQuantity(quantity);

    const product = await Product.findById(productId);
    if (!product) {
      throw new AppError('Product not found', 404);
    }

    const trimmedUser = userName.trim();
    const existingItem = await Cart.findOne({ userName: trimmedUser, productId });
    const desiredQuantity = existingItem ? existingItem.quantity + quantity : quantity;

    if (desiredQuantity > product.stock) {
      throw new AppError(
        `Insufficient stock for ${product.productName}. Available: ${product.stock}`,
        400
      );
    }

    let cartItem;
    if (existingItem) {
      existingItem.quantity = desiredQuantity;
      cartItem = await existingItem.save();
    } else {
      cartItem = await Cart.create({
        userName: trimmedUser,
        productId,
        quantity,
      });
    }

    await cartItem.populate('productId');

    res.status(201).json({
      success: true,
      message: 'Product added to cart',
      data: cartItem,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/cart/:userName - Retrieve cart items of a user.
 */
const getUserCart = async (req, res, next) => {
  try {
    const userName = req.params.userName.trim();
    const cartItems = await Cart.find({ userName })
      .populate('productId')
      .sort({ addedAt: -1 });

    res.status(200).json({
      success: true,
      count: cartItems.length,
      data: cartItems,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/cart/:id - Update product quantity in cart.
 */
const updateCartQuantity = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id, 'cart item ID');
    const quantity = parsePositiveQuantity(req.body.quantity);

    const cartItem = await Cart.findById(req.params.id);
    if (!cartItem) {
      throw new AppError('Cart item not found', 404);
    }

    const product = await Product.findById(cartItem.productId);
    if (!product) {
      throw new AppError('Referenced product not found', 404);
    }

    if (quantity > product.stock) {
      throw new AppError(
        `Insufficient stock for ${product.productName}. Available: ${product.stock}`,
        400
      );
    }

    cartItem.quantity = quantity;
    await cartItem.save();
    await cartItem.populate('productId');

    res.status(200).json({
      success: true,
      message: 'Cart item updated successfully',
      data: cartItem,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/cart/:id - Remove an item from cart.
 */
const removeFromCart = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id, 'cart item ID');
    const cartItem = await Cart.findByIdAndDelete(req.params.id);

    if (!cartItem) {
      throw new AppError('Cart item not found', 404);
    }

    res.status(200).json({
      success: true,
      message: 'Cart item removed successfully',
      data: cartItem,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  addToCart,
  getUserCart,
  updateCartQuantity,
  removeFromCart,
};
