const mongoose = require('mongoose');
const User = require('./user');

const RequestSchema = new mongoose.Schema({

  soldier: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  soldierName: {
    type: String,
    default: 'Unknown Soldier'
  },
  item: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Inventory',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: 1
  },
  base: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Approved', 'Rejected'],
    default: 'pending'
  },
  description: {
    type: String,        
    default: ''
  },
  rejectionReason: {
    type: String,
    default: ''
  },
  officer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  officerName: {
    type: String
  },
 returnRequested: { type: Boolean, default: false },

 returnStatus: { type: String, enum: ['None', 'Return Requested', 'Returned'], default: 'None' },

  returnDate: {
  type: Date
  },
  returned: {
  type: Boolean,
  default: false
}



}, { timestamps: true });

RequestSchema.pre('validate', async function(next) {
  if (!this.soldierName || this.isModified('soldier')) {
    try {
      const user = await User.findById(this.soldier).select('name');
      this.soldierName = user?.name || 'Unknown Soldier';
    } catch (err) {
      this.soldierName = 'Unknown Soldier';
    }
  }
  next();
});

module.exports = mongoose.model('Request', RequestSchema);