const mongoose = require('mongoose');

const InventorySchema = new mongoose.Schema({
  name: String,
  serialNumber: String,
  type: String,
  quantity: {
    type: Number,
    required:true,
    default: 1,
    min: 0
  },
  base: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Base',
    default: null
  }
});

module.exports = mongoose.models.Inventory || mongoose.model('Inventory', InventorySchema);

