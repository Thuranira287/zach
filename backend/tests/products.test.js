const request = require('supertest')
const app = require('../server')
const db = require('../db')

describe('Products Routes', () => {
  let authToken
  let adminToken

  beforeAll(async () => {
    // Create admin user
    const adminData = {
      name: 'Admin User',
      email: 'admin@test.com',
      phone: '+254700000001',
      password: 'password123',
      role: 'admin'
    }

    // Insert admin user directly
    await db.execute(
      'INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)',
      [adminData.name, adminData.email, adminData.phone, '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', adminData.role]
    )

    // Login as admin
    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: adminData.email,
        password: adminData.password
      })

    adminToken = loginResponse.body.token
  })

  beforeEach(async () => {
    // Clean up test products
    await db.execute('DELETE FROM products WHERE name LIKE "Test Product%"')
  })

  afterAll(async () => {
    // Clean up test data
    await db.execute('DELETE FROM products WHERE name LIKE "Test Product%"')
    await db.execute('DELETE FROM users WHERE email = "admin@test.com"')
    await db.end()
  })

  describe('GET /api/products', () => {
    it('should get products without authentication', async () => {
      const response = await request(app)
        .get('/api/products')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(Array.isArray(response.body.products)).toBe(true)
    })

    it('should get products with pagination', async () => {
      const response = await request(app)
        .get('/api/products?page=1&limit=5')
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.pagination).toBeDefined()
      expect(response.body.pagination.currentPage).toBe(1)
    })

    it('should search products', async () => {
      const response = await request(app)
        .get('/api/products?search=tomato')
        .expect(200)

      expect(response.body.success).toBe(true)
    })
  })

  describe('POST /api/products', () => {
    it('should create product with admin token', async () => {
      const productData = {
        name: 'Test Product',
        description: 'Test Description',
        price: 100.00,
        stock_quantity: 50,
        category: 'Test Category',
        sku: 'TEST001'
      }

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect(201)

      expect(response.body.success).toBe(true)
      expect(response.body.product.name).toBe(productData.name)
    })

    it('should return error without admin token', async () => {
      const productData = {
        name: 'Test Product',
        price: 100.00,
        stock_quantity: 50
      }

      const response = await request(app)
        .post('/api/products')
        .send(productData)
        .expect(401)

      expect(response.body.success).toBe(false)
    })

    it('should return error for invalid product data', async () => {
      const productData = {
        name: '', // Empty name
        price: -10, // Negative price
        stock_quantity: -5 // Negative stock
      }

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect(400)

      expect(response.body.success).toBe(false)
    })
  })

  describe('GET /api/products/:id', () => {
    let productId

    beforeEach(async () => {
      // Create a test product
      const [result] = await db.execute(
        'INSERT INTO products (name, description, price, stock_quantity, category) VALUES (?, ?, ?, ?, ?)',
        ['Test Product', 'Test Description', 100.00, 50, 'Test Category']
      )
      productId = result.insertId
    })

    it('should get product by ID', async () => {
      const response = await request(app)
        .get(`/api/products/${productId}`)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.product.id).toBe(productId)
      expect(response.body.product.name).toBe('Test Product')
    })

    it('should return error for non-existent product', async () => {
      const response = await request(app)
        .get('/api/products/99999')
        .expect(404)

      expect(response.body.success).toBe(false)
    })

    it('should return error for invalid product ID', async () => {
      const response = await request(app)
        .get('/api/products/invalid')
        .expect(400)

      expect(response.body.success).toBe(false)
    })
  })

  describe('PUT /api/products/:id', () => {
    let productId

    beforeEach(async () => {
      // Create a test product
      const [result] = await db.execute(
        'INSERT INTO products (name, description, price, stock_quantity, category) VALUES (?, ?, ?, ?, ?)',
        ['Test Product', 'Test Description', 100.00, 50, 'Test Category']
      )
      productId = result.insertId
    })

    it('should update product with admin token', async () => {
      const updateData = {
        name: 'Updated Test Product',
        price: 150.00,
        stock_quantity: 75
      }

      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200)

      expect(response.body.success).toBe(true)
      expect(response.body.product.name).toBe(updateData.name)
      expect(response.body.product.price).toBe(updateData.price)
    })

    it('should return error without admin token', async () => {
      const updateData = {
        name: 'Updated Test Product'
      }

      const response = await request(app)
        .put(`/api/products/${productId}`)
        .send(updateData)
        .expect(401)

      expect(response.body.success).toBe(false)
    })
  })

  describe('DELETE /api/products/:id', () => {
    let productId

    beforeEach(async () => {
      // Create a test product
      const [result] = await db.execute(
        'INSERT INTO products (name, description, price, stock_quantity, category) VALUES (?, ?, ?, ?, ?)',
        ['Test Product', 'Test Description', 100.00, 50, 'Test Category']
      )
      productId = result.insertId
    })

    it('should delete product with admin token', async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200)

      expect(response.body.success).toBe(true)

      // Verify product is soft deleted
      const [products] = await db.execute(
        'SELECT is_active FROM products WHERE id = ?',
        [productId]
      )
      expect(products[0].is_active).toBe(0)
    })

    it('should return error without admin token', async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .expect(401)

      expect(response.body.success).toBe(false)
    })
  })
})