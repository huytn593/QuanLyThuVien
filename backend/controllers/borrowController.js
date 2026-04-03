const { Book, Rental, Order, OrderDetail, Payment, sequelize, User } = require('../models');
const { buildVnpayUrl } = require('../config/vnpay');

exports.borrowBook = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { bookId } = req.body;
    // Note: Assuming req.user is decoded by authMiddleware and has _id or id
    const userId = req.user.id || req.user._id; 
    
    // Prevent admin from borrowing books
    if (req.user.role === 'admin') {
      await transaction.rollback();
      return res.status(403).json({ success: false, message: 'Admin không được phép mượn sách.' });
    }
    
    // Check if book exists and is available
    const book = await Book.findByPk(bookId, { transaction });
    if (!book) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Book not found.' });
    }
    if (book.available <= 0) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Book is not available.' });
    }

    // Check if user already has an active or pending rental for this book
    const existingRental = await Rental.findOne({
      where: {
        user_id: userId,
        book_id: bookId,
        status: ['borrowed', 'pending']
      },
      transaction
    });

    if (existingRental) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'You have already borrowed/rented this book.' });
    }

    // Decrease available quantity
    book.available -= 1;
    await book.save({ transaction });

    if (!book.is_new) {
      // FREE BORROW FLOW
      const order = await Order.create({
        user_id: userId,
        total_amount: 0,
        status: 'completed'
      }, { transaction });

      const orderDetail = await OrderDetail.create({
        order_id: order.id,
        book_id: book.id,
        type: 'borrow',
        price: 0
      }, { transaction });

      const rental = await Rental.create({
        order_detail_id: orderDetail.id,
        user_id: userId,
        book_id: book.id,
        status: 'borrowed'
      }, { transaction });

      await transaction.commit();
      return res.status(201).json({ success: true, message: 'Book borrowed successfully.', data: rental });
      
    } else {
      // PAID RENT FLOW (is_new === true)
      const order = await Order.create({
        user_id: userId,
        total_amount: book.rental_fee,
        status: 'pending'
      }, { transaction });

      const orderDetail = await OrderDetail.create({
        order_id: order.id,
        book_id: book.id,
        type: 'rent',
        price: book.rental_fee
      }, { transaction });

      const rental = await Rental.create({
        order_detail_id: orderDetail.id,
        user_id: userId,
        book_id: book.id,
        status: 'pending' // pending payment
      }, { transaction });

      const payment = await Payment.create({
        order_id: order.id,
        amount: book.rental_fee,
        status: 'pending'
      }, { transaction });

      // Build VNPAY URL
      // Requires IP address. Using standard express proxy IP fetch
      let ipAddr = req.headers['x-forwarded-for'] ||
        req.connection.remoteAddress ||
        req.socket.remoteAddress ||
        req.connection.socket.remoteAddress;

      const vnpayUrl = buildVnpayUrl(order.id, book.rental_fee, ipAddr);

      await transaction.commit();
      
      // Tell frontend to redirect for payment
      return res.status(200).json({ 
        success: true, 
        message: 'Redirecting to payment gateway...', 
        paymentUrl: vnpayUrl 
      });
    }

  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.checkoutCart = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { bookIds } = req.body;
    const userId = req.user.id || req.user._id;

    if (req.user.role === 'admin') {
      await transaction.rollback();
      return res.status(403).json({ success: false, message: 'Admin không được phép mượn sách.' });
    }

    if (!Array.isArray(bookIds) || bookIds.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ success: false, message: 'Giỏ hàng trống.' });
    }

    let totalAmount = 0;
    const booksToCheckout = [];

    for (let currentBookId of bookIds) {
      const book = await Book.findByPk(currentBookId, { transaction });
      if (!book) {
        await transaction.rollback();
        return res.status(404).json({ success: false, message: 'Không tìm thấy sách trong giỏ hàng.' });
      }

      // Cancel any stale PENDING rental for this book (from previous failed checkout)
      const stalePendingRental = await Rental.findOne({
        where: { user_id: userId, book_id: currentBookId, status: 'pending' },
        transaction
      });
      if (stalePendingRental) {
        // Restore the available count since we will re-decrement below
        book.available += 1;
        await book.save({ transaction });
        await stalePendingRental.destroy({ transaction });
      }

      // Block only if actively borrowed (not pending)
      const activeBorrow = await Rental.findOne({
        where: { user_id: userId, book_id: currentBookId, status: 'borrowed' },
        transaction
      });
      if (activeBorrow) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: `Bạn đang mượn sách "${book.title}" rồi.` });
      }

      if (book.available <= 0) {
        await transaction.rollback();
        return res.status(400).json({ success: false, message: `Sách "${book.title}" đã hết.` });
      }

      booksToCheckout.push(book);
      if (book.is_new) {
        totalAmount += Number(book.rental_fee) || 0;
      }
    }

    const orderStatus = totalAmount > 0 ? 'pending' : 'completed';
    const rentalStatus = totalAmount > 0 ? 'pending' : 'borrowed';

    const order = await Order.create({
      user_id: userId,
      total_amount: totalAmount,
      status: orderStatus
    }, { transaction });

    for (let book of booksToCheckout) {
      book.available -= 1;
      await book.save({ transaction });

      const price = book.is_new ? book.rental_fee : 0;
      const type = book.is_new ? 'rent' : 'borrow';

      const orderDetail = await OrderDetail.create({
        order_id: order.id,
        book_id: book.id,
        type,
        price
      }, { transaction });

      await Rental.create({
        order_detail_id: orderDetail.id,
        user_id: userId,
        book_id: book.id,
        status: rentalStatus
      }, { transaction });
    }

    if (totalAmount > 0) {
      await Payment.create({
        order_id: order.id,
        amount: totalAmount,
        status: 'pending'
      }, { transaction });

      const ipAddr = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
        req.socket?.remoteAddress || '127.0.0.1';

      const vnpayUrl = buildVnpayUrl(order.id, totalAmount, ipAddr);
      await transaction.commit();

      return res.status(200).json({
        success: true,
        message: 'Chuyển đến cổng thanh toán VNPAY...',
        paymentUrl: vnpayUrl
      });
    }

    // All free – committed
    await transaction.commit();
    return res.status(201).json({ success: true, message: 'Mượn sách thành công!' });

  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.returnBook = async (req, res) => {
  const transaction = await sequelize.transaction();
  try {
    const { bookId, borrowerId, action = 'request' } = req.body;
    const requesterId = req.user.id || req.user._id;
    const role = req.user.role;
    const isAdmin = role === 'admin';
    
    // User can only request. Admin can confirm, reject, force.
    if (!isAdmin && action !== 'request') {
       await transaction.rollback();
       return res.status(403).json({ success: false, message: 'Forbidden action.' });
    }

    const targetUserId = (isAdmin && borrowerId) ? borrowerId : requesterId;
    
    let validCurrentStatuses = [];
    if (action === 'request') validCurrentStatuses = ['borrowed'];
    if (action === 'confirm' || action === 'reject') validCurrentStatuses = ['pending_return'];
    if (action === 'force') validCurrentStatuses = ['borrowed', 'pending_return'];

    const rental = await Rental.findOne({
      where: {
        user_id: targetUserId,
        book_id: bookId,
        status: validCurrentStatuses
      },
      transaction
    });

    if (!rental) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy lượt mượn phù hợp để thao tác.' });
    }

    if (action === 'request') {
      rental.status = 'pending_return';
      await rental.save({ transaction });
      await transaction.commit();
      return res.json({ success: true, message: 'Đã gửi yêu cầu trả sách. Đang chờ xác nhận.' });
    }

    if (action === 'reject') {
      rental.status = 'borrowed';
      await rental.save({ transaction });
      await transaction.commit();
      return res.json({ success: true, message: 'Đã từ chối yêu cầu trả sách.' });
    }

    if (action === 'confirm') rental.status = 'returned';
    if (action === 'force') rental.status = 'force_returned';
    
    rental.return_date = new Date();
    await rental.save({ transaction });

    // Increase available quantity
    const book = await Book.findByPk(bookId, { transaction });
    if (book) {
      book.available += 1;
      await book.save({ transaction });
    }

    await transaction.commit();
    res.json({ success: true, message: action === 'force' ? 'Đã thu hồi sách.' : 'Xác nhận trả sách thành công.' });
  } catch (error) {
    await transaction.rollback();
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getBorrowHistory = async (req, res) => {
  try {
    const userId = req.user.id || req.user._id;
    const role = req.user.role;
    
    let whereClause = {};
    if (role !== 'admin') {
      whereClause = { user_id: userId };
    }

    const records = await Rental.findAll({
      where: whereClause,
      include: [
        { model: Book },
        { model: User, attributes: ['id', 'name', 'email'] }
      ],
      order: [['borrow_date', 'DESC']]
    });

    const formattedRecords = records.map(r => {
      const rec = r.toJSON();
      return {
        _id: rec.id, // for frontend compatibility
        bookId: rec.Book, // for frontend compatibility
        user: rec.User, // Borrower info
        borrowDate: rec.borrow_date,
        returnDate: rec.return_date,
        status: rec.status
      }
    });
      
    res.json({ success: true, data: formattedRecords });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
