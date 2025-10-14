const express = require('express')
const axios = require('axios')
const crypto = require('crypto')
const db = require('../db')
const { authenticateToken } = require('../middleware/auth')

const router = express.Router()

// M-Pesa configuration
const MPESA_BASE_URL = 'https://sandbox.safaricom.co.ke' // Use production URL in production
const CONSUMER_KEY = process.env.MPESA_CONSUMER_KEY
const CONSUMER_SECRET = process.env.MPESA_CONSUMER_SECRET
const SHORTCODE = process.env.MPESA_SHORTCODE
const PASSKEY = process.env.MPESA_PASSKEY
const CALLBACK_URL = process.env.MPESA_CALLBACK_URL

// Get M-Pesa access token
const getAccessToken = async () => {
  try {
    const auth = Buffer.from(`${CONSUMER_KEY}:${CONSUMER_SECRET}`).toString('base64')
    
    const response = await axios.get(`${MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
      headers: {
        'Authorization': `Basic ${auth}`
      }
    })

    return response.data.access_token
  } catch (error) {
    console.error('Error getting access token:', error.response?.data || error.message)
    throw new Error('Failed to get M-Pesa access token')
  }
}

// Generate password for STK push
const generatePassword = () => {
  const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, -3)
  const password = Buffer.from(`${SHORTCODE}${PASSKEY}${timestamp}`).toString('base64')
  return { password, timestamp }
}

// Initiate STK Push
router.post('/stk-push', authenticateToken, async (req, res, next) => {
  try {
    const { phone, amount, order_id, account_reference, transaction_desc } = req.body

    if (!phone || !amount || !order_id) {
      return res.status(400).json({
        success: false,
        message: 'Phone number, amount, and order ID are required'
      })
    }

    // Validate order exists and belongs to user
    const [orders] = await db.execute(
      'SELECT id, user_id, total_amount, status FROM orders WHERE id = ?',
      [order_id]
    )

    if (orders.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      })
    }

    const order = orders[0]

    if (order.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Order is not in pending status'
      })
    }

    if (order.total_amount !== parseFloat(amount)) {
      return res.status(400).json({
        success: false,
        message: 'Amount mismatch'
      })
    }

    // Get access token
    const accessToken = await getAccessToken()

    // Generate password
    const { password, timestamp } = generatePassword()

    // Format phone number
    const formattedPhone = phone.startsWith('+') ? phone.slice(1) : phone
    const phoneNumber = `254${formattedPhone.slice(-9)}`

    // STK Push request
    const stkPushData = {
      BusinessShortCode: SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(amount),
      PartyA: phoneNumber,
      PartyB: SHORTCODE,
      PhoneNumber: phoneNumber,
      CallBackURL: CALLBACK_URL,
      AccountReference: account_reference || `SAKU-${order_id}`,
      TransactionDesc: transaction_desc || `Saku Grocery Order #${order_id}`
    }

    const response = await axios.post(
      `${MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest`,
      stkPushData,
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    )

    const { CheckoutRequestID, MerchantRequestID, ResponseCode, ResponseDescription } = response.data

    if (ResponseCode === '0') {
      // Save payment transaction
      await db.execute(
        'INSERT INTO payment_transactions (order_id, checkout_request_id, merchant_request_id, amount, phone_number) VALUES (?, ?, ?, ?, ?)',
        [order_id, CheckoutRequestID, MerchantRequestID, amount, phoneNumber]
      )

      res.json({
        success: true,
        message: 'Payment request sent successfully',
        checkout_request_id: CheckoutRequestID,
        merchant_request_id: MerchantRequestID
      })
    } else {
      res.status(400).json({
        success: false,
        message: ResponseDescription || 'Failed to initiate payment'
      })
    }
  } catch (error) {
    console.error('STK Push error:', error.response?.data || error.message)
    next(error)
  }
})

// M-Pesa callback webhook
router.post('/callback', async (req, res, next) => {
  try {
    const { Body } = req.body
    const { stkCallback } = Body

    if (!stkCallback) {
      return res.status(400).json({
        success: false,
        message: 'Invalid callback data'
      })
    }

    const { CheckoutRequestID, ResultCode, ResultDesc, CallbackMetadata } = stkCallback

    // Find the payment transaction
    const [transactions] = await db.execute(
      'SELECT * FROM payment_transactions WHERE checkout_request_id = ?',
      [CheckoutRequestID]
    )

    if (transactions.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      })
    }

    const transaction = transactions[0]

    if (ResultCode === 0) {
      // Payment successful
      const metadata = CallbackMetadata?.Item || []
      const receiptNumber = metadata.find(item => item.Name === 'MpesaReceiptNumber')?.Value
      const transactionDate = metadata.find(item => item.Name === 'TransactionDate')?.Value

      // Update payment transaction
      await db.execute(
        'UPDATE payment_transactions SET status = "completed", mpesa_receipt_number = ?, transaction_date = FROM_UNIXTIME(?) WHERE checkout_request_id = ?',
        [receiptNumber, transactionDate, CheckoutRequestID]
      )

      // Update order
      await db.execute(
        'UPDATE orders SET payment_status = "paid", mpesa_receipt_number = ?, status = "confirmed" WHERE id = ?',
        [receiptNumber, transaction.order_id]
      )

      console.log(`Payment successful for order ${transaction.order_id}. Receipt: ${receiptNumber}`)
    } else {
      // Payment failed
      await db.execute(
        'UPDATE payment_transactions SET status = "failed" WHERE checkout_request_id = ?',
        [CheckoutRequestID]
      )

      await db.execute(
        'UPDATE orders SET payment_status = "failed" WHERE id = ?',
        [transaction.order_id]
      )

      console.log(`Payment failed for order ${transaction.order_id}. Reason: ${ResultDesc}`)
    }

    res.json({
      success: true,
      message: 'Callback processed successfully'
    })
  } catch (error) {
    console.error('Callback error:', error)
    next(error)
  }
})

// Verify payment status
router.get('/verify/:checkoutRequestId', authenticateToken, async (req, res, next) => {
  try {
    const { checkoutRequestId } = req.params

    const [transactions] = await db.execute(
      'SELECT pt.*, o.user_id, o.status as order_status FROM payment_transactions pt LEFT JOIN orders o ON pt.order_id = o.id WHERE pt.checkout_request_id = ?',
      [checkoutRequestId]
    )

    if (transactions.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Transaction not found'
      })
    }

    const transaction = transactions[0]

    // Check if user owns this transaction
    if (transaction.user_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      })
    }

    res.json({
      success: true,
      transaction: {
        checkout_request_id: transaction.checkout_request_id,
        status: transaction.status,
        amount: transaction.amount,
        phone_number: transaction.phone_number,
        mpesa_receipt_number: transaction.mpesa_receipt_number,
        order_status: transaction.order_status,
        created_at: transaction.created_at,
        transaction_date: transaction.transaction_date
      }
    })
  } catch (error) {
    next(error)
  }
})

// Get payment history
router.get('/history', authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id
    const page = parseInt(req.query.page) || 1
    const limit = parseInt(req.query.limit) || 10
    const offset = (page - 1) * limit

    const [transactions] = await db.execute(
      `SELECT pt.*, o.total_amount, o.status as order_status
       FROM payment_transactions pt
       LEFT JOIN orders o ON pt.order_id = o.id
       WHERE o.user_id = ?
       ORDER BY pt.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, limit, offset]
    )

    const [countResult] = await db.execute(
      `SELECT COUNT(*) as total
       FROM payment_transactions pt
       LEFT JOIN orders o ON pt.order_id = o.id
       WHERE o.user_id = ?`,
      [userId]
    )

    const totalTransactions = countResult[0].total
    const totalPages = Math.ceil(totalTransactions / limit)

    res.json({
      success: true,
      transactions,
      pagination: {
        currentPage: page,
        totalPages,
        totalTransactions,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    })
  } catch (error) {
    next(error)
  }
})

module.exports = router