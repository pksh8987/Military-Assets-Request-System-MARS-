const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');
const createPermanentAdmin = require('./initAdmin'); // Added for admin setup

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/bases', require('./routes/bases'));
app.use('/api/soldier', require('./routes/soldier'));
app.use('/api/officer', require('./routes/officer')); // Fixed missing '/'

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => {
  console.log("✅ MongoDB connected");
  
  // Create permanent admin after DB is ready
  createPermanentAdmin();

  // Start server
  app.listen(process.env.PORT, () => {
    console.log(`🚀 Server running on port ${process.env.PORT}`);
  });
})
.catch(err => console.error("❌ MongoDB connection error:", err));
