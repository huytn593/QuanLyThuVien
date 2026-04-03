const sequelize = require('../config/database');

const Role = require('./Role');
const User = require('./User');
const Category = require('./Category');
const Publisher = require('./Publisher');
const Author = require('./Author');
const Book = require('./Book');
const BookAuthor = require('./BookAuthor');
const Order = require('./Order');
const OrderDetail = require('./OrderDetail');
const Payment = require('./Payment');
const Rental = require('./Rental');
const PasswordReset = require('./PasswordReset');

// Reconstruct relationships
Role.hasMany(User, { foreignKey: 'role_id' });
User.belongsTo(Role, { foreignKey: 'role_id' });

Category.hasMany(Book, { foreignKey: 'category_id' });
Book.belongsTo(Category, { foreignKey: 'category_id' });

Publisher.hasMany(Book, { foreignKey: 'publisher_id' });
Book.belongsTo(Publisher, { foreignKey: 'publisher_id' });

Book.belongsToMany(Author, { through: BookAuthor, foreignKey: 'book_id', otherKey: 'author_id' });
Author.belongsToMany(Book, { through: BookAuthor, foreignKey: 'author_id', otherKey: 'book_id' });

User.hasMany(Order, { foreignKey: 'user_id' });
Order.belongsTo(User, { foreignKey: 'user_id' });

Order.hasMany(OrderDetail, { foreignKey: 'order_id' });
OrderDetail.belongsTo(Order, { foreignKey: 'order_id' });

Book.hasMany(OrderDetail, { foreignKey: 'book_id' });
OrderDetail.belongsTo(Book, { foreignKey: 'book_id' });

Order.hasOne(Payment, { foreignKey: 'order_id' });
Payment.belongsTo(Order, { foreignKey: 'order_id' });

OrderDetail.hasMany(Rental, { foreignKey: 'order_detail_id' });
Rental.belongsTo(OrderDetail, { foreignKey: 'order_detail_id' });

User.hasMany(Rental, { foreignKey: 'user_id' });
Rental.belongsTo(User, { foreignKey: 'user_id' });

Book.hasMany(Rental, { foreignKey: 'book_id' });
Rental.belongsTo(Book, { foreignKey: 'book_id' });

User.hasMany(PasswordReset, { foreignKey: 'email', sourceKey: 'email' });
PasswordReset.belongsTo(User, { foreignKey: 'email', targetKey: 'email' });

module.exports = {
  sequelize,
  Role,
  User,
  Category,
  Publisher,
  Author,
  Book,
  BookAuthor,
  Order,
  OrderDetail,
  Payment,
  Rental,
  PasswordReset
};
