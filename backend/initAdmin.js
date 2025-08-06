// backend/initAdmin.js
const User = require('./models/user');
const bcrypt = require('bcryptjs');

async function createPermanentAdmin() {
  const email = 'admin@mars.com'; // permanent admin email
  const password = '123'; // fixed password for demo

  const existingAdmin = await User.findOne({ email });

  if (!existingAdmin) {
    //const hashedPassword = await bcrypt.hash(password, 10);
    const newAdmin = new User({
      name: 'Super Admin',
      email: email,
      password: password,
      role: 'admin',
      base: null // Optional: assign base ID if needed
    });

    await newAdmin.save();
    //console.log(`✅ Permanent admin created — Email: ${email} | Password: ${password}`);
  } else {
   // console.log('ℹ️ Permanent admin already exists.');
  }
}

module.exports = createPermanentAdmin;
