const Booking = require('../models/Booking');
const Donation = require('../models/Donation');
const Event = require('../models/Event');
const Seva = require('../models/Seva');
const User = require('../models/User');

const dashboardStats = async (req, res) => {
  try {
    const [totalBookings, pendingBookings, approvedBookings, rejectedBookings, totalDonations, totalUsers, totalSevas, totalEvents, donationSummary] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ status: 'pending' }),
      Booking.countDocuments({ status: 'approved' }),
      Booking.countDocuments({ status: 'rejected' }),
      Donation.countDocuments(),
      User.countDocuments(),
      Seva.countDocuments(),
      Event.countDocuments(),
      Donation.aggregate([
        { $match: { status: 'paid' } },
        { $group: { _id: null, totalAmount: { $sum: '$amount' } } },
      ]),
    ]);

    res.json({
      stats: {
        totalBookings,
        pendingBookings,
        approvedBookings,
        rejectedBookings,
        totalDonations,
        totalDonationAmount: donationSummary[0]?.totalAmount || 0,
        totalUsers,
        totalSevas,
        totalEvents,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load dashboard stats', error: error.message });
  }
};

module.exports = {
  dashboardStats,
};