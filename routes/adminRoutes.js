const express = require('express');

const { dashboardStats } = require('../controllers/adminController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/dashboard', authenticateToken, authorizeRoles('admin'), dashboardStats);

module.exports = router;