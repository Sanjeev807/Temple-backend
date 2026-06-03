const express = require('express');

const { listSevas, addSeva } = require('../controllers/sevaController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', listSevas);
router.post('/', authenticateToken, authorizeRoles('admin'), addSeva);

module.exports = router;