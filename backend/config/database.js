const { Sequelize } = require('sequelize');

const sequelize = new Sequelize(
  process.env.DB_NAME || 'QLTV',
  process.env.DB_USER || 'root',
  process.env.DB_PASS || 'root@123',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: process.env.DB_DIALECT || 'mysql',
    logging: false, // Set to console.log to see SQL queries
    define: {
      timestamps: false // We will handle some timestamps explicitly, or map them
    }
  }
);

module.exports = sequelize;
