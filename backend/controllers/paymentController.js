const { verifyVnpayIpn } = require('../config/vnpay');
const { Order, Payment, Rental, Book, OrderDetail, sequelize } = require('../models');

// ─────────────────────────────────────────────────────────────────────────────
// Helper: finalise a paid order (used by both Return URL and IPN)
// ─────────────────────────────────────────────────────────────────────────────
async function confirmPaymentSuccess(order, payment, transactionNo, transaction) {
  payment.status = 'success';
  payment.transaction_no = transactionNo;
  await payment.save({ transaction });

  order.status = 'completed';
  await order.save({ transaction });

  // Activate all pending rentals linked to this order
  const pendingRentals = await Rental.findAll({
    where: { status: 'pending' },
    include: [{ model: OrderDetail, where: { order_id: order.id }, required: true }],
    transaction
  });

  for (const r of pendingRentals) {
    r.status = 'borrowed';
    r.borrow_date = new Date();
    await r.save({ transaction });
  }
}

async function cancelPayment(order, payment, transactionNo, transaction) {
  payment.status = 'failed';
  payment.transaction_no = String(transactionNo || '');
  await payment.save({ transaction });

  order.status = 'cancelled';
  await order.save({ transaction });

  // Restore availability & delete pending rentals
  const pendingRentals = await Rental.findAll({
    where: { status: 'pending' },
    include: [{ model: OrderDetail, where: { order_id: order.id }, required: true }],
    transaction
  });

  for (const r of pendingRentals) {
    const book = await Book.findByPk(r.book_id, { transaction });
    if (book) { book.available += 1; await book.save({ transaction }); }
    await r.destroy({ transaction });
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Return URL — browser redirect from VNPAY back to our server
// ─────────────────────────────────────────────────────────────────────────────
exports.vnpayReturn = async (req, res) => {
  const vnp_Params = req.query;
  const orderId      = vnp_Params['vnp_TxnRef'];
  const rspCode      = vnp_Params['vnp_ResponseCode'];
  const transactionNo = vnp_Params['vnp_TransactionNo'];

  const isValidSign = verifyVnpayIpn({ ...vnp_Params });
  if (!isValidSign) {
    return res.redirect(`${process.env.VNP_FRONTEND_RETURN_URL}?status=checksum_failed`);
  }

  const transaction = await sequelize.transaction();
  try {
    const order = await Order.findByPk(orderId, { transaction });
    if (!order) { await transaction.rollback(); return res.redirect(`${process.env.VNP_FRONTEND_RETURN_URL}?status=error`); }

    const payment = await Payment.findOne({ where: { order_id: order.id }, transaction });
    if (!payment) { await transaction.rollback(); return res.redirect(`${process.env.VNP_FRONTEND_RETURN_URL}?status=error`); }

    if (payment.status !== 'pending') {
      await transaction.rollback();
      // Already processed by IPN, redirect based on current status
      const s = payment.status === 'success' ? 'success' : 'failed';
      return res.redirect(`${process.env.VNP_FRONTEND_RETURN_URL}?status=${s}`);
    }

    if (rspCode === '00') {
      await confirmPaymentSuccess(order, payment, transactionNo, transaction);
      await transaction.commit();
      return res.redirect(`${process.env.VNP_FRONTEND_RETURN_URL}?status=success`);
    } else {
      await cancelPayment(order, payment, transactionNo, transaction);
      await transaction.commit();
      return res.redirect(`${process.env.VNP_FRONTEND_RETURN_URL}?status=failed&code=${rspCode}`);
    }
  } catch (error) {
    console.error('[VNPAY Return Error]', error.message);
    await transaction.rollback();
    return res.redirect(`${process.env.VNP_FRONTEND_RETURN_URL}?status=error`);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// IPN — server-to-server from VNPAY. Must respond { RspCode, Message }
// ─────────────────────────────────────────────────────────────────────────────
exports.vnpayIpn = async (req, res) => {
  const vnp_Params    = { ...req.query, ...req.body };
  const orderId       = vnp_Params['vnp_TxnRef'];
  const rspCode       = vnp_Params['vnp_ResponseCode'];
  const transactionNo = vnp_Params['vnp_TransactionNo'];
  const vnp_Amount    = parseInt(vnp_Params['vnp_Amount']);

  if (!verifyVnpayIpn({ ...vnp_Params })) {
    return res.json({ RspCode: '97', Message: 'Invalid signature' });
  }

  const transaction = await sequelize.transaction();
  try {
    const order = await Order.findByPk(orderId, { transaction });
    if (!order) { await transaction.rollback(); return res.json({ RspCode: '01', Message: 'Order not found' }); }

    // Check amount integrity (VNPAY sends amount*100)
    if (order.total_amount * 100 !== vnp_Amount) {
      await transaction.rollback();
      return res.json({ RspCode: '04', Message: 'Invalid amount' });
    }

    const payment = await Payment.findOne({ where: { order_id: order.id }, transaction });
    if (!payment) { await transaction.rollback(); return res.json({ RspCode: '01', Message: 'Payment not found' }); }

    if (payment.status !== 'pending') {
      await transaction.rollback();
      return res.json({ RspCode: '02', Message: 'Already confirmed' });
    }

    if (rspCode === '00') {
      await confirmPaymentSuccess(order, payment, transactionNo, transaction);
    } else {
      await cancelPayment(order, payment, transactionNo, transaction);
    }

    await transaction.commit();
    console.log(`[IPN] Order ${orderId} processed. Code: ${rspCode}`);
    return res.json({ RspCode: '00', Message: 'Confirm success' });

  } catch (error) {
    console.error('[VNPAY IPN Error]', error.message);
    await transaction.rollback();
    return res.json({ RspCode: '99', Message: 'Internal error' });
  }
};
