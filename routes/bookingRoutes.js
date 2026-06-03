const express = require('express');

const { createBooking, listBookings, updateBookingStatus } = require('../controllers/bookingController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authenticateToken, authorizeRoles('devotee', 'admin'), createBooking);
router.get('/', authenticateToken, listBookings);
router.patch('/:bookingId/status', authenticateToken, authorizeRoles('admin'), updateBookingStatus);

module.exports = router;