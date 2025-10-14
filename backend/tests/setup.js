// Test setup file
const db = require('../db')

// Global test setup
beforeAll(async () => {
  // Wait for database connection
  await new Promise(resolve => setTimeout(resolve, 1000))
})

// Global test teardown
afterAll(async () => {
  // Close database connection
  await db.end()
})