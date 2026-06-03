const express = require('express');

const { addEvent, listEvents } = require('../controllers/eventController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', listEvents);
router.post('/', authenticateToken, authorizeRoles('admin'), addEvent);

module.exports = router;