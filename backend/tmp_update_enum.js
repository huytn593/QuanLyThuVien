const { sequelize } = require('./models/index.js');

async function updateEnum() {
  try {
    await sequelize.authenticate();
    console.log('Connection has been established successfully.');
    
    await sequelize.query("ALTER TABLE rentals MODIFY COLUMN status ENUM('borrowed', 'pending_return', 'returned', 'force_returned', 'pending') DEFAULT 'borrowed';");
    console.log('Enum updated successfully!');
    
  } catch (error) {
    console.error('Unable to connect to the database or run query:', error);
  } finally {
    process.exit();
  }
}

updateEnum();
