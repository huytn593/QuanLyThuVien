const express = require('express');
const router = express.Router();
const borrowController = require('../controllers/borrowController');
const { authMiddleware } = require('../utils/authMiddleware');

router.post('/', authMiddleware, borrowController.borrowBook);
router.post('/checkout', authMiddleware, borrowController.checkoutCart);
router.post('/return', authMiddleware, borrowController.returnBook);
router.get('/history', authMiddleware, borrowController.getBorrowHistory);

module.exports = router;
