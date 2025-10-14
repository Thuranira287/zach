import request from 'supertest'
import app from '../server.js'
import pool from '../db.js'

beforeAll(async () => {
  // Ensure schema exists for tests. Use test DB via env if set externally.
})

afterAll(async () => {
  await pool.end?.()
})

describe('Auth', () => {
  it('registers and logs in a user', async () => {
    const email = `user${Date.now()}@test.com`
    const res = await request(app).post('/api/auth/register').send({ name: 'Test', email, password: 'secret123' })
    expect(res.status).toBe(201)
    expect(res.body.token).toBeTruthy()

    const login = await request(app).post('/api/auth/login').send({ email, password: 'secret123' })
    expect(login.status).toBe(200)
    expect(login.body.token).toBeTruthy()
  })
})
