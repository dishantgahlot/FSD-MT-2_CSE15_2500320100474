const mongoose = require('mongoose');
const Product = require('../models/Product');
const { AppError } = require('../middleware/errorHandler');

/**
 * Validate whether a string is a valid MongoDB ObjectId.
 */
const ensureValidObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}: ${id}`, 400);
  }
};

/**
 * POST /api/products - Add a new product.
 */
const createProduct = async (req, res, next) => {
  try {
    const { productName, category, price, stock, description } = req.body;
    const product = await Product.create({
      productName,
      category,
      price,
      stock,
      description,
    });

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: product,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/products - Retrieve all products.
 */
const getAllProducts = async (req, res, next) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: products.length,
      data: products,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/products/:id - Retrieve a product by ID.
 */
const getProductById = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id, 'product ID');
    const product = await Product.findById(req.params.id);

    if (!product) {
      throw new AppError('Product not found', 404);
    }

    res.status(200).json({
      success: true,
      data: product,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/products/:id - Update product details.
 */
const updateProduct = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id, 'product ID');

    const allowedFields = ['productName', 'category', 'price', 'stock', 'description'];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const product = await Product.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!product) {
      throw new AppError('Product not found', 404);
    }

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      data: product,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/products/:id - Delete a product.
 */
const deleteProduct = async (req, res, next) => {
  try {
    ensureValidObjectId(req.params.id, 'product ID');
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      throw new AppError('Product not found', 404);
    }

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
      data: product,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  getProductById,
  updateProduct,
  deleteProduct,
};
