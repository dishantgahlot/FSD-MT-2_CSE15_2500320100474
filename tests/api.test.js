const assert = require('node:assert/strict');
const http = require('node:http');
const mongoose = require('mongoose');
const app = require('../server');

const TEST_MONGO_URI =
  process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/fsd_mt2_ecommerce_test';

let server;
let baseUrl;

const request = async (method, path, body) => {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' },
  };
  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${path}`, options);
  const data = await res.json();
  return { status: res.status, data };
};

const runTests = async () => {
  await mongoose.connect(TEST_MONGO_URI);
  await mongoose.connection.db.dropDatabase();

  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;

  try {
    // 1. Health check
    let res = await request('GET', '/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.success, true);

    // 2. Product validation errors (400)
    res = await request('POST', '/api/products', {
      productName: 'Bad Price',
      category: 'Electronics',
      price: 0,
      stock: 5,
    });
    assert.equal(res.status, 400);

    res = await request('POST', '/api/products', {
      productName: 'Negative Stock',
      category: 'Electronics',
      price: 100,
      stock: -1,
    });
    assert.equal(res.status, 400);

    // 3. Create products (201)
    res = await request('POST', '/api/products', {
      productName: 'Wireless Mouse',
      category: 'Electronics',
      price: 500,
      stock: 10,
      description: 'Ergonomic mouse',
    });
    assert.equal(res.status, 201);
    const product1 = res.data.data;
    assert.equal(product1.productName, 'Wireless Mouse');

    res = await request('POST', '/api/products', {
      productName: 'Mechanical Keyboard',
      category: 'Electronics',
      price: 1500,
      stock: 5,
    });
    assert.equal(res.status, 201);
    const product2 = res.data.data;

    // 4. Get all products & get by ID (200, 400, 404)
    res = await request('GET', '/api/products');
    assert.equal(res.status, 200);
    assert.equal(res.data.count, 2);

    res = await request('GET', `/api/products/${product1._id}`);
    assert.equal(res.status, 200);
    assert.equal(res.data.data._id, product1._id);

    res = await request('GET', '/api/products/invalid-id');
    assert.equal(res.status, 400);

    res = await request('GET', `/api/products/${new mongoose.Types.ObjectId()}`);
    assert.equal(res.status, 404);

    // 5. Update product (200 & 400 validation)
    res = await request('PUT', `/api/products/${product1._id}`, { price: 550 });
    assert.equal(res.status, 200);
    assert.equal(res.data.data.price, 550);

    res = await request('PUT', `/api/products/${product1._id}`, { stock: -5 });
    assert.equal(res.status, 400);

    // 6. Cart validation & CRUD (201, 200, 400, 404)
    res = await request('POST', '/api/cart', {
      userName: 'dishant',
      productId: new mongoose.Types.ObjectId().toString(),
      quantity: 1,
    });
    assert.equal(res.status, 404);

    res = await request('POST', '/api/cart', {
      userName: 'dishant',
      productId: product1._id,
      quantity: 0,
    });
    assert.equal(res.status, 400);

    res = await request('POST', '/api/cart', {
      userName: 'dishant',
      productId: product1._id,
      quantity: 99,
    });
    assert.equal(res.status, 400);

    res = await request('POST', '/api/cart', {
      userName: 'dishant',
      productId: product1._id,
      quantity: 2,
    });
    assert.equal(res.status, 201);
    const cartItem = res.data.data;
    assert.equal(cartItem.productId.productName, 'Wireless Mouse');

    res = await request('GET', '/api/cart/dishant');
    assert.equal(res.status, 200);
    assert.equal(res.data.count, 1);

    res = await request('PUT', `/api/cart/${cartItem._id}`, { quantity: 3 });
    assert.equal(res.status, 200);
    assert.equal(res.data.data.quantity, 3);

    res = await request('PUT', `/api/cart/${cartItem._id}`, { quantity: 50 });
    assert.equal(res.status, 400);

    // 7. Order validation, dynamic totalAmount, stock reduction, status updates
    res = await request('POST', '/api/orders', {
      userName: 'dishant',
      products: [{ productId: product2._id, quantity: 99 }],
    });
    assert.equal(res.status, 400);

    res = await request('POST', '/api/orders', {
      userName: 'dishant',
      products: [
        { productId: product1._id, quantity: 2 },
        { productId: product2._id, quantity: 1 },
      ],
    });
    assert.equal(res.status, 201);
    const order = res.data.data;
    assert.equal(order.orderStatus, 'Placed');
    assert.equal(order.totalAmount, 550 * 2 + 1500 * 1);

    // Verify stock was reduced
    res = await request('GET', `/api/products/${product1._id}`);
    assert.equal(res.data.data.stock, 8);
    res = await request('GET', `/api/products/${product2._id}`);
    assert.equal(res.data.data.stock, 4);

    // Get all orders & get order by ID
    res = await request('GET', '/api/orders');
    assert.equal(res.status, 200);
    assert.equal(res.data.count, 1);

    res = await request('GET', `/api/orders/${order._id}`);
    assert.equal(res.status, 200);

    // Update order status (valid & invalid)
    res = await request('PUT', `/api/orders/${order._id}/status`, {
      orderStatus: 'Cancelled',
    });
    assert.equal(res.status, 400);

    res = await request('PUT', `/api/orders/${order._id}/status`, {
      orderStatus: 'Shipped',
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.data.orderStatus, 'Shipped');

    res = await request('PUT', `/api/orders/${order._id}/status`, {
      orderStatus: 'Delivered',
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.data.orderStatus, 'Delivered');

    // 8. Delete cart item & delete product
    res = await request('DELETE', `/api/cart/${cartItem._id}`);
    assert.equal(res.status, 200);

    res = await request('DELETE', `/api/products/${product2._id}`);
    assert.equal(res.status, 200);

    // 9. Unknown route returns 404
    res = await request('GET', '/api/unknown');
    assert.equal(res.status, 404);

    console.log('All API integration tests passed!');
  } finally {
    await mongoose.connection.db.dropDatabase();
    await mongoose.disconnect();
    server.close();
  }
};

runTests().catch((err) => {
  console.error('Test failure:', err);
  process.exit(1);
});
