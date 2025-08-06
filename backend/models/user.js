const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['soldier', 'officer', 'admin'],
    default: 'soldier'
  },
  base: {
    type: mongoose.Schema.Types.ObjectId,
    required: false,
    ref: 'Base'
  }
});

UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});


module.exports = mongoose.models.User || mongoose.model('User', UserSchema);


//module.exports = mongoose.model('User', UserSchema);