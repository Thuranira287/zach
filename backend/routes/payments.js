import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate } from '../middleware/auth.js';
import { query } from '../db.js';

// NOTE: This is a mocked M-Pesa integration for development.
// Replace with actual Daraja API calls as needed.

const router = express.Router();

router.post('/mpesa/stkpush', authenticate, body('order_id').isInt(), body('phone').isMobilePhone('any'), async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
  const { order_id, phone } = req.body;
  try {
    const [order] = await query('SELECT * FROM orders WHERE id=? AND user_id=?', [order_id, req.user.id]);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const checkoutRequestId = `CHK_${Date.now()}`;
    await query('UPDATE orders SET mpesa_checkout_request_id=? WHERE id=?', [checkoutRequestId, order_id]);
    await query('INSERT INTO payments (order_id, provider, amount, status) VALUES (?,?,?,?)', [order_id, 'mpesa', order.total_amount, 'initiated']);

    // In real life, call Daraja STK push API and return response to client.
    res.json({ ok: true, checkoutRequestId });
  } catch (err) { next(err); }
});

router.post('/mpesa/webhook', body('ResultCode').isInt(), async (req, res, next) => {
  try {
    const { ResultCode, CheckoutRequestID, MpesaReceiptNumber, Amount } = req.body;
    const success = Number(ResultCode) === 0;

    const orders = await query('SELECT id FROM orders WHERE mpesa_checkout_request_id=?', [CheckoutRequestID]);
    if (!orders.length) return res.status(404).json({ error: 'Order not found for webhook' });
    const orderId = orders[0].id;

    await query('UPDATE payments SET status=?, raw_payload=? WHERE order_id=?', [success ? 'success' : 'failed', JSON.stringify(req.body), orderId]);
    await query('UPDATE orders SET status=?, mpesa_receipt_number=? WHERE id=?', [success ? 'paid' : 'pending', MpesaReceiptNumber || null, orderId]);

    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
