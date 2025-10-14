import express from 'express';
import axios from 'axios';
import { body, validationResult } from 'express-validator';
import db from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// Get M-Pesa access token
async function getMpesaToken() {
  const auth = Buffer.from(
    `${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`
  ).toString('base64');

  const response = await axios.get(
    'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
    {
      headers: {
        Authorization: `Basic ${auth}`
      }
    }
  );

  return response.data.access_token;
}

// Initiate STK push
router.post('/stk-push',
  authenticate,
  [
    body('order_id').isInt({ min: 1 }).withMessage('Valid order ID is required'),
    body('phone').matches(/^254[0-9]{9}$/).withMessage('Phone must be in format 254XXXXXXXXX')
  ],
  async (req, res, next) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { order_id, phone } = req.body;

      // Verify order belongs to user
      const [orders] = await db.query(
        'SELECT id, total_amount, status FROM orders WHERE id = ? AND user_id = ?',
        [order_id, req.user.id]
      );

      if (orders.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      const order = orders[0];

      if (order.status === 'paid') {
        return res.status(400).json({ error: 'Order already paid' });
      }

      // Get access token
      const accessToken = await getMpesaToken();

      // Prepare STK push request
      const timestamp = new Date().toISOString().replace(/[^0-9]/g, '').slice(0, 14);
      const password = Buffer.from(
        `${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${timestamp}`
      ).toString('base64');

      const stkPushData = {
        BusinessShortCode: process.env.MPESA_SHORTCODE,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.ceil(order.total_amount), // Round up to nearest shilling
        PartyA: phone,
        PartyB: process.env.MPESA_SHORTCODE,
        PhoneNumber: phone,
        CallBackURL: process.env.MPESA_CALLBACK_URL,
        AccountReference: `Order${order_id}`,
        TransactionDesc: `Payment for Order #${order_id}`
      };

      const response = await axios.post(
        'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
        stkPushData,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      // Store transaction reference
      await db.query(
        'UPDATE orders SET payment_ref = ? WHERE id = ?',
        [response.data.CheckoutRequestID, order_id]
      );

      res.json({
        message: 'STK push initiated',
        checkoutRequestId: response.data.CheckoutRequestID,
        merchantRequestId: response.data.MerchantRequestID
      });
    } catch (error) {
      if (error.response) {
        return res.status(error.response.status).json({
          error: 'M-Pesa request failed',
          details: error.response.data
        });
      }
      next(error);
    }
  }
);

// M-Pesa callback
router.post('/callback', async (req, res, next) => {
  try {
    const { Body } = req.body;
    
    if (!Body || !Body.stkCallback) {
      return res.status(400).json({ error: 'Invalid callback data' });
    }

    const { CheckoutRequestID, ResultCode, ResultDesc } = Body.stkCallback;

    // Find order by payment reference
    const [orders] = await db.query(
      'SELECT id FROM orders WHERE payment_ref = ?',
      [CheckoutRequestID]
    );

    if (orders.length === 0) {
      console.error('Order not found for payment ref:', CheckoutRequestID);
      return res.json({ message: 'Order not found' });
    }

    const orderId = orders[0].id;

    // Update order status based on payment result
    if (ResultCode === 0) {
      // Payment successful
      await db.query(
        'UPDATE orders SET status = ?, payment_status = ? WHERE id = ?',
        ['paid', 'completed', orderId]
      );
      console.log(`✅ Payment successful for order ${orderId}`);
    } else {
      // Payment failed
      await db.query(
        'UPDATE orders SET payment_status = ? WHERE id = ?',
        ['failed', orderId]
      );
      console.log(`❌ Payment failed for order ${orderId}: ${ResultDesc}`);
    }

    res.json({ message: 'Callback processed' });
  } catch (error) {
    console.error('Callback error:', error);
    next(error);
  }
});

// Check payment status
router.get('/status/:orderId',
  authenticate,
  async (req, res, next) => {
    try {
      const [orders] = await db.query(
        'SELECT status, payment_status, payment_ref FROM orders WHERE id = ? AND user_id = ?',
        [req.params.orderId, req.user.id]
      );

      if (orders.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }

      res.json(orders[0]);
    } catch (error) {
      next(error);
    }
  }
);

export default router;
