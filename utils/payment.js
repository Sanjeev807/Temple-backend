const crypto = require('crypto');
const Razorpay = require('razorpay');

const createRazorpayClient = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    throw new Error('Razorpay credentials are not configured');
  }

  return new Razorpay({
    key_id,
    key_secret,
  });
};

const createRazorpayOrder = async ({ amount, currency = 'INR', receipt }) => {
  const client = createRazorpayClient();
  return client.orders.create({
    amount: Math.round(Number(amount) * 100),
    currency,
    receipt,
    payment_capture: 1,
  });
};

const verifyRazorpaySignature = ({ orderId, paymentId, signature }) => {
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || '')
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return expectedSignature === signature;
};

module.exports = {
  createRazorpayOrder,
  verifyRazorpaySignature,
};