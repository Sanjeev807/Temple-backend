const Donation = require('../models/Donation');
const { createRazorpayOrder, verifyRazorpaySignature } = require('../utils/payment');
const { sendEmail } = require('../utils/email');

const buildReceiptUrl = (donationId) => `/api/donations/${donationId}/receipt`;

const createDonation = async (req, res) => {
  try {
    const { amount, category } = req.body;

    if (!amount || !category) {
      return res.status(400).json({ message: 'Amount and category are required' });
    }

    if (!['temple', 'annadana'].includes(category)) {
      return res.status(400).json({ message: 'Category must be temple or annadana' });
    }

    const donation = await Donation.create({
      userId: req.user._id,
      amount,
      category,
      status: 'pending',
    });

    const receipt = `DON-${donation._id.toString().slice(-8).toUpperCase()}`;
    const order = await createRazorpayOrder({
      amount,
      receipt,
    });

    donation.orderId = order.id;
    donation.receiptUrl = buildReceiptUrl(donation._id);
    await donation.save();

    sendEmail({
      to: req.user.email,
      subject: 'Donation Payment Started',
      text: `Your ${category} donation for INR ${amount} has been initiated. Use order ID ${order.id} to complete payment.`,
      html: `<p>Your <strong>${category}</strong> donation for <strong>INR ${amount}</strong> has been initiated.</p><p>Order ID: ${order.id}</p>`,
    }).catch(() => undefined);

    res.status(201).json({
      message: 'Donation order created',
      donation,
      razorpayOrder: order,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create donation', error: error.message });
  }
};

const verifyDonation = async (req, res) => {
  try {
    const { orderId, paymentId, signature } = req.body;

    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ message: 'orderId, paymentId, and signature are required' });
    }

    const isValidSignature = verifyRazorpaySignature({
      orderId,
      paymentId,
      signature,
    });

    if (!isValidSignature) {
      return res.status(400).json({ message: 'Invalid payment signature' });
    }

    const donation = await Donation.findOne({ orderId });
    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    if (req.user.role !== 'admin' && donation.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    donation.paymentId = paymentId;
    donation.status = 'paid';
    donation.receiptUrl = buildReceiptUrl(donation._id);
    await donation.save();

    sendEmail({
      to: req.user.email,
      subject: 'Donation Payment Successful',
      text: `Your donation of INR ${donation.amount} for ${donation.category} was successfully received. Receipt: ${donation.receiptUrl}`,
      html: `<p>Your donation of <strong>INR ${donation.amount}</strong> for <strong>${donation.category}</strong> was successfully received.</p><p>Receipt: ${donation.receiptUrl}</p>`,
    }).catch(() => undefined);

    res.json({ message: 'Donation verified successfully', donation });
  } catch (error) {
    res.status(500).json({ message: 'Failed to verify donation', error: error.message });
  }
};

const listDonations = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { userId: req.user._id };

    const donations = await Donation.find(filter)
      .populate('userId', 'name email role')
      .sort({ createdAt: -1 });

    res.json({ donations });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch donations', error: error.message });
  }
};

const getDonationReceipt = async (req, res) => {
  try {
    const donation = await Donation.findById(req.params.donationId).populate('userId', 'name email role');

    if (!donation) {
      return res.status(404).json({ message: 'Donation not found' });
    }

    if (req.user.role !== 'admin' && donation.userId._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({
      receiptNumber: `RCPT-${donation._id.toString().slice(-8).toUpperCase()}`,
      donationId: donation._id,
      name: donation.userId.name,
      email: donation.userId.email,
      amount: donation.amount,
      category: donation.category,
      paymentId: donation.paymentId,
      status: donation.status,
      generatedAt: donation.updatedAt,
      receiptUrl: donation.receiptUrl,
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate receipt', error: error.message });
  }
};

module.exports = {
  createDonation,
  verifyDonation,
  listDonations,
  getDonationReceipt,
};