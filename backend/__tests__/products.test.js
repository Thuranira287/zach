import request from 'supertest';
import app from '../server.js';

describe('Product Endpoints', () => {
  let adminToken;
  let customerToken;

  beforeAll(async () => {
    // Create admin user
    const adminRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Admin User',
        email: `admin${Date.now()}@test.com`,
        password: 'password123'
      });
    
    // Note: In real scenario, you'd need to update the user role to 'admin' in DB
    adminToken = adminRes.body.token;

    // Create customer user
    const customerRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Customer User',
        email: `customer${Date.now()}@test.com`,
        password: 'password123'
      });
    
    customerToken = customerRes.body.token;
  });

  describe('GET /api/products', () => {
    it('should get all products', async () => {
      const res = await request(app)
        .get('/api/products');

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('products');
      expect(res.body).toHaveProperty('pagination');
      expect(Array.isArray(res.body.products)).toBe(true);
    });

    it('should support pagination', async () => {
      const res = await request(app)
        .get('/api/products?page=1&limit=5');

      expect(res.statusCode).toBe(200);
      expect(res.body.pagination.page).toBe(1);
      expect(res.body.pagination.limit).toBe(5);
    });

    it('should support search', async () => {
      const res = await request(app)
        .get('/api/products?search=rice');

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty('products');
    });
  });

  describe('GET /api/products/:id', () => {
    it('should get a single product', async () => {
      // First get all products to get an ID
      const productsRes = await request(app).get('/api/products');
      
      if (productsRes.body.products.length > 0) {
        const productId = productsRes.body.products[0].id;
        
        const res = await request(app)
          .get(`/api/products/${productId}`);

        expect(res.statusCode).toBe(200);
        expect(res.body).toHaveProperty('id');
        expect(res.body).toHaveProperty('name');
      }
    });

    it('should return 404 for non-existent product', async () => {
      const res = await request(app)
        .get('/api/products/999999');

      expect(res.statusCode).toBe(404);
    });
  });

  describe('POST /api/products', () => {
    it('should require authentication', async () => {
      const res = await request(app)
        .post('/api/products')
        .send({
          name: 'Test Product',
          price: 100,
          stock: 50
        });

      expect(res.statusCode).toBe(401);
    });

    it('should validate required fields', async () => {
      const res = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Test Product'
          // Missing price and stock
        });

      expect(res.statusCode).toBe(400);
    });
  });
});
