const crypto = require('crypto');
const QRCode = require('qrcode');

const Booking = require('../models/Booking');
const Seva = require('../models/Seva');
const { sendEmail } = require('../utils/email');

const buildDayRange = (dateValue) => {
  const requestedDate = new Date(dateValue);

  if (Number.isNaN(requestedDate.getTime())) {
    return null;
  }

  const start = new Date(requestedDate);
  start.setHours(0, 0, 0, 0);

  const end = new Date(requestedDate);
  end.setHours(23, 59, 59, 999);

  return { start, end };
};

const generateConfirmationCode = () => {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
};

const createBooking = async (req, res) => {
  try {
    const { sevaId, date, timeSlot } = req.body;

    if (!sevaId || !date || !timeSlot) {
      return res.status(400).json({ message: 'Seva, date, and time slot are required' });
    }

    const seva = await Seva.findById(sevaId);
    if (!seva) {
      return res.status(404).json({ message: 'Seva not found' });
    }

    const dayRange = buildDayRange(date);
    if (!dayRange) {
      return res.status(400).json({ message: 'Invalid date provided' });
    }

    const bookingsInSlot = await Booking.countDocuments({
      sevaId,
      timeSlot,
      date: { $gte: dayRange.start, $lte: dayRange.end },
      status: { $in: ['pending', 'approved'] },
    });

    if (bookingsInSlot >= seva.maxBookingsPerSlot) {
      return res.status(409).json({ message: 'Selected slot is fully booked' });
    }

    const confirmationCode = generateConfirmationCode();
    const booking = await Booking.create({
      userId: req.user._id,
      sevaId,
      date: dayRange.start,
      timeSlot,
      status: 'pending',
      confirmationCode,
    });

    const qrPayload = JSON.stringify({
      bookingId: booking._id,
      confirmationCode,
      seva: seva.name,
      date: dayRange.start.toISOString(),
      timeSlot,
    });

    try {
      booking.qrCodeUrl = await QRCode.toDataURL(qrPayload);
      await booking.save();
    } catch (qrError) {
      booking.qrCodeUrl = null;
    }

    const populatedBooking = await Booking.findById(booking._id)
      .populate('userId', 'name email role')
      .populate('sevaId', 'name description price duration maxBookingsPerSlot');

    sendEmail({
      to: populatedBooking.userId.email,
      subject: 'Booking Confirmation Received',
      text: `Your booking for ${populatedBooking.sevaId.name} on ${dayRange.start.toDateString()} at ${timeSlot} has been received. Confirmation code: ${confirmationCode}.`,
      html: `<p>Your booking for <strong>${populatedBooking.sevaId.name}</strong> has been received.</p><p><strong>Date:</strong> ${dayRange.start.toDateString()}<br /><strong>Time Slot:</strong> ${timeSlot}<br /><strong>Confirmation Code:</strong> ${confirmationCode}</p>`,
    }).catch(() => undefined);

    res.status(201).json({ message: 'Booking created successfully', booking: populatedBooking });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create booking', error: error.message });
  }
};

const listBookings = async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { userId: req.user._id };

    const bookings = await Booking.find(filter)
      .populate('userId', 'name email role')
      .populate('sevaId', 'name description price duration maxBookingsPerSlot')
      .sort({ createdAt: -1 });

    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: 'Failed to fetch bookings', error: error.message });
  }
};

const updateBookingStatus = async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected' });
    }

    const booking = await Booking.findByIdAndUpdate(
      bookingId,
      { status },
      { new: true }
    )
      .populate('userId', 'name email role')
      .populate('sevaId', 'name description price duration maxBookingsPerSlot');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const emailSubject = status === 'approved' ? 'Booking Approved' : 'Booking Rejected';
    const emailText = `Your booking for ${booking.sevaId.name} has been ${status}.`;

    sendEmail({
      to: booking.userId.email,
      subject: emailSubject,
      text: emailText,
      html: `<p>Your booking for <strong>${booking.sevaId.name}</strong> has been <strong>${status}</strong>.</p>`,
    }).catch(() => undefined);

    res.json({ message: 'Booking status updated', booking });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update booking', error: error.message });
  }
};

module.exports = {
  createBooking,
  listBookings,
  updateBookingStatus,
};