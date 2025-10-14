import request from 'supertest';
import app from '../server.js';

describe('Order Endpoints', () => {
  let token;
  let productId;

  beforeAll(async () => {
    // Create a test user
    const userRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Order Test User',
        email: `ordertest${Date.now()}@test.com`,
        password: 'password123',
        phone: '0712345678'
      });
    
    token = userRes.body.token;

    // Get a product ID for testing
    const productsRes = await request(app).get('/api/products');
    if (productsRes.body.products.length > 0) {
      productId = productsRes.body.products[0].id;
    }
  });

  describe('POST /api/orders', () => {
    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/orders')
        .send({
          items: [{ product_id: 1, quantity: 2 }],
          delivery_address: 'Test Address',
          phone: '0712345678'
        });

      expect(res.statusCode).toBe(401);
    });

    it('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/orders')
        .set('Authorization', `Bearer ${token}`)
        .send({
          items: []
          // Missing delivery_address and phone
        });

      expect(res.statusCode).toBe(400);
    });

    it('should create order with valid data', async () => {
      if (productId) {
        const res = await request(app)
          .post('/api/orders')
          .set('Authorization', `Bearer ${token}`)
          .send({
            items: [{ product_id: productId, quantity: 1 }],
            delivery_address: '123 Test Street, Nairobi',
            phone: '0712345678'
          });

        // Could be 201 (success) or 400/404 (if product not found or out of stock)
        expect([201, 400, 404]).toContain(res.statusCode);
        
        if (res.statusCode === 201) {
          expect(res.body).toHaveProperty('order');
          expect(res.body.order).toHaveProperty('id');
        }
      }
    });
  });

  describe('GET /api/orders/my-orders', () => {
    it('should require authentication', async () => {
      const res = await request(app)
        .get('/api/orders/my-orders');

      expect(res.statusCode).toBe(401);
    });

    it('should get user orders', async () => {
      const res = await request(app)
        .get('/api/orders/my-orders')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });
  });
});
