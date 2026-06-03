const express = require('express');

const {
  createDonation,
  verifyDonation,
  listDonations,
  getDonationReceipt,
} = require('../controllers/donationController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', authenticateToken, authorizeRoles('devotee', 'admin'), createDonation);
router.get('/', authenticateToken, listDonations);
router.post('/verify', authenticateToken, authorizeRoles('devotee', 'admin'), verifyDonation);
router.get('/:donationId/receipt', authenticateToken, getDonationReceipt);

module.exports = router;