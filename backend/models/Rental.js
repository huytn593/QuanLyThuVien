const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Rental = sequelize.define('Rental', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  order_detail_id: { type: DataTypes.INTEGER, allowNull: false },
  user_id: { type: DataTypes.INTEGER, allowNull: false },
  book_id: { type: DataTypes.INTEGER, allowNull: false },
  borrow_date: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  return_date: { type: DataTypes.DATE },
  status: { type: DataTypes.ENUM('borrowed', 'pending_return', 'returned', 'force_returned', 'pending'), defaultValue: 'borrowed' }
}, { tableName: 'rentals', timestamps: false });

module.exports = Rental;
