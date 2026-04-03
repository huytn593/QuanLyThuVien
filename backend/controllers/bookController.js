const { Book, Category, Publisher, Author, BookAuthor } = require('../models');

exports.getAllBooks = async (req, res) => {
  try {
    const books = await Book.findAll({
      include: [
        { model: Category },
        { model: Publisher },
        { model: Author }
      ],
      order: [['created_at', 'DESC']]
    });

    // Format for existing frontend compatibility and new fields
    const formattedBooks = books.map(book => {
      const b = book.toJSON();
      b.category = b.Category ? b.Category.name : 'Unknown';
      b.publisher = b.Publisher ? b.Publisher.name : 'Unknown';
      b.author = b.Authors && b.Authors.length > 0 ? b.Authors.map(a => a.name).join(', ') : 'Unknown';
      return b;
    });

    res.json({ success: true, data: formattedBooks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getBookById = async (req, res) => {
  try {
    const book = await Book.findByPk(req.params.id, {
      include: [
        { model: Category },
        { model: Publisher },
        { model: Author }
      ]
    });

    if (!book) return res.status(404).json({ success: false, message: 'Book not found.' });

    const b = book.toJSON();
    b.category = b.Category ? b.Category.name : 'Unknown';
    b.publisher = b.Publisher ? b.Publisher.name : 'Unknown';
    b.author = b.Authors && b.Authors.length > 0 ? b.Authors.map(a => a.name).join(', ') : 'Unknown';

    res.json({ success: true, data: b });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.createBook = async (req, res) => {
  try {
    const { title, author, category, quantity, is_new, rental_fee } = req.body;

    if (!title || !quantity) {
      return res.status(400).json({ success: false, message: 'Tiêu đề và số lượng là bắt buộc.' });
    }

    // Resolve or create Category
    const [cat] = await require('../models').Category.findOrCreate({
      where: { name: category || 'Chung' },
      defaults: { name: category || 'Chung' }
    });

    // Resolve or create Publisher (default)
    const [pub] = await require('../models').Publisher.findOrCreate({
      where: { name: 'QLTV' },
      defaults: { name: 'QLTV', address: 'Hà Nội' }
    });

    const book = await Book.create({
      title,
      category_id: cat.id,
      publisher_id: pub.id,
      quantity: parseInt(quantity) || 1,
      available: parseInt(quantity) || 1,
      is_new: is_new === true || is_new === 'true',
      rental_fee: parseFloat(rental_fee) || 0.00
    });

    // Resolve or create Author and link
    if (author) {
      const [aut] = await require('../models').Author.findOrCreate({
        where: { name: author },
        defaults: { name: author }
      });
      await require('../models').BookAuthor.create({
        book_id: book.id,
        author_id: aut.id
      });
    }

    res.status(201).json({ success: true, data: book });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.updateBook = async (req, res) => {
  try {
    const { title, category_id, publisher_id, quantity, available, is_new, rental_fee } = req.body;
    
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ success: false, message: 'Book not found.' });
    
    await book.update({
      title: title || book.title, 
      category_id: category_id || book.category_id, 
      publisher_id: publisher_id || book.publisher_id, 
      quantity: quantity !== undefined ? quantity : book.quantity, 
      available: available !== undefined ? available : book.available,
      is_new: is_new !== undefined ? is_new : book.is_new,
      rental_fee: rental_fee !== undefined ? rental_fee : book.rental_fee
    });

    res.json({ success: true, data: book });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteBook = async (req, res) => {
  try {
    const book = await Book.findByPk(req.params.id);
    if (!book) return res.status(404).json({ success: false, message: 'Book not found.' });

    await book.destroy();

    res.json({ success: true, message: 'Book deleted successfully.' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
