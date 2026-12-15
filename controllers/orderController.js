const Order = require('../models/Order');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const { AppError, ensureValidObjectId } = require('../middleware/errorHandler');

const ALLOWED_STATUS_UPDATES = ['Shipped', 'Delivered'];

/**
 * Resolve order items either from request body or from the user's cart.
 */
const resolveRequestedItems = async (userName, bodyProducts) => {
  if (bodyProducts !== undefined) {
    if (!Array.isArray(bodyProducts) || bodyProducts.length === 0) {
      throw new AppError('products must be a non-empty array', 400);
    }
    return bodyProducts;
  }

  const cartItems = await Cart.find({ userName });
  if (cartItems.length === 0) {
    throw new AppError('products array is required or user cart is empty', 400);
  }
  return cartItems.map((item) => ({
    productId: item.productId.toString(),
    quantity: item.quantity,
  }));
};

/**
 * POST /api/orders - Place a new order.
 */
const placeOrder = async (req, res, next) => {
  try {
    const { userName, products } = req.body;

    if (!userName || typeof userName !== 'string' || !userName.trim()) {
      throw new AppError('userName is required', 400);
    }

    const trimmedUser = userName.trim();
    const usedCartFallback = products === undefined;
    const requestedItems = await resolveRequestedItems(trimmedUser, products);

    // Aggregate quantities per productId so duplicate entries are validated accurately.
    const aggregatedQuantities = new Map();
    for (const item of requestedItems) {
      if (!item || !item.productId) {
        throw new AppError('Each order item must include productId', 400);
      }
      ensureValidObjectId(item.productId, 'productId');

      if (typeof item.quantity !== 'number' || Number.isNaN(item.quantity) || item.quantity <= 0) {
        throw new AppError('Each order item quantity must be greater than zero', 400);
      }

      const key = item.productId.toString();
      aggregatedQuantities.set(key, (aggregatedQuantities.get(key) || 0) + item.quantity);
    }

    const productRecords = [];
    let totalAmount = 0;

    for (const [productId, quantity] of aggregatedQuantities.entries()) {
      const product = await Product.findById(productId);
      if (!product) {
        throw new AppError(`Product not found: ${productId}`, 404);
      }
      if (product.stock < quantity) {
        throw new AppError(
          `Insufficient stock for ${product.productName}. Available: ${product.stock}, requested: ${quantity}`,
          400
        );
      }
      productRecords.push({ product, quantity });
      totalAmount += product.price * quantity;
    }

    const orderProducts = productRecords.map(({ product, quantity }) => ({
      productId: product._id,
      productName: product.productName,
      price: product.price,
      quantity,
    }));

    const order = await Order.create({
      userName: trimmedUser,
      products: orderProducts,
      totalAmount,
      orderStatus: 'Placed',
    });

    // Reduce product stock after successful order placement.
    for (const { product, quantity } of productRecords) {
      product.stock -= quantity;
      await product.save();
    }

    if (usedCartFallback) {
      await Cart.deleteMany({ userName: trimmedUser });
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: order,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/orders - Retrieve all orders.
 */
const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ orderDate: -1 });
    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/orders/:id - Retrieve order by ID.
 */
const getOrderById = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id, 'order ID');
    const order = await Order.findById(req.params.id);

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/orders/:id/status - Update order status to Shipped or Delivered.
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id, 'order ID');
    const { orderStatus } = req.body;

    if (!orderStatus || !ALLOWED_STATUS_UPDATES.includes(orderStatus)) {
      throw new AppError(
        `orderStatus must be one of: ${ALLOWED_STATUS_UPDATES.join(', ')}`,
        400
      );
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { orderStatus },
      { returnDocument: 'after', runValidators: true }
    );

    if (!order) {
      throw new AppError('Order not found', 404);
    }

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      data: order,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  placeOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
};
