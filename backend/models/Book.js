const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Book = sequelize.define('Book', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(255), allowNull: false },
  category_id: { type: DataTypes.INTEGER, allowNull: false },
  publisher_id: { type: DataTypes.INTEGER, allowNull: false },
  quantity: { type: DataTypes.INTEGER, defaultValue: 0 },
  available: { type: DataTypes.INTEGER, defaultValue: 0 },
  is_new: { type: DataTypes.BOOLEAN, defaultValue: false },
  rental_fee: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0.00 },
  cover_image: { type: DataTypes.STRING(255) },
  created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { tableName: 'books', timestamps: false });

module.exports = Book;
