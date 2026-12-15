const express = require('express');
const {
  addToCart,
  getUserCart,
  updateCartQuantity,
  removeFromCart,
} = require('../controllers/cartController');

const router = express.Router();

router.post('/', addToCart);
router.get('/:userName', getUserCart);
router.put('/:id', updateCartQuantity);
router.delete('/:id', removeFromCart);

module.exports = router;
