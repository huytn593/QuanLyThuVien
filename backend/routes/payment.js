const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/paymentController');

router.get('/vnpay_return', paymentController.vnpayReturn);
router.get('/vnpay_ipn', paymentController.vnpayIpn);
router.post('/vnpay_ipn', paymentController.vnpayIpn);

module.exports = router;

