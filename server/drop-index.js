require('dotenv').config();
const mongoose = require('mongoose');

async function dropEmailIndex() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');
    
    // Drop the problematic index
    await mongoose.connection.collection('users').dropIndex('email_1');
    console.log('Successfully dropped the email_1 index');
    
  } catch (err) {
    if (err.codeName === 'IndexNotFound') {
      console.log('Index email_1 was not found or already dropped.');
    } else {
      console.error('Error dropping index:', err);
    }
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected');
  }
}

dropEmailIndex();
