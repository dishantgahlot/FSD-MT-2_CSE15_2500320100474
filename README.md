# FSD-MT-2_CSE15_2500320100474

Node.js, Express, and MongoDB (Mongoose) REST API for Product Management, Shopping Cart Management, and Order Management.

## Project Structure

- `config/db.js` — MongoDB connection setup
- `models/` — Mongoose schemas (`Product.js`, `Cart.js`, `Order.js`)
- `controllers/` — Request handlers (`productController.js`, `cartController.js`, `orderController.js`)
- `routes/` — Express routers (`productRoutes.js`, `cartRoutes.js`, `orderRoutes.js`)
- `middleware/errorHandler.js` — Centralized error & 404 handling
- `tests/api.test.js` — End-to-end API integration tests
- `server.js` — Express application entry point

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables (see `.env.example`):
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/fsd_mt2_ecommerce
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Run integration tests:
   ```bash
   npm test
   ```

## API Endpoints

### Module 1: Product Management (`/api/products`)
- `POST /api/products` — Add a new product (`productName`, `category`, `price > 0`, `stock >= 0`, `description`)
- `GET /api/products` — Retrieve all products
- `GET /api/products/:id` — Retrieve product by ID
- `PUT /api/products/:id` — Update product details
- `DELETE /api/products/:id` — Delete a product

### Module 2: Shopping Cart Management (`/api/cart`)
- `POST /api/cart` — Add a product to cart (`userName`, `productId`, `quantity > 0`)
- `GET /api/cart/:userName` — Retrieve cart items of a user (populated with product details)
- `PUT /api/cart/:id` — Update product quantity
- `DELETE /api/cart/:id` — Remove an item from cart

### Module 3: Order Management (`/api/orders`)
- `POST /api/orders` — Place a new order (validates stock, computes `totalAmount`, reduces stock, sets `orderStatus` to `Placed`)
- `GET /api/orders` — Retrieve all orders
- `GET /api/orders/:id` — Retrieve order by ID
- `PUT /api/orders/:id/status` — Update order status (`Shipped` or `Delivered`)
