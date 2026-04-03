const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const OrderDetail = sequelize.define('OrderDetail', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  order_id: { type: DataTypes.INTEGER, allowNull: false },
  book_id: { type: DataTypes.INTEGER, allowNull: false },
  type: { type: DataTypes.ENUM('borrow', 'rent'), allowNull: false },
  price: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0.00 }
}, { tableName: 'order_details', timestamps: false });

module.exports = OrderDetail;
