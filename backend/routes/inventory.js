const express = require('express');
const router = express.Router();
const InventoryItem = require('../models/inventory');
const { verifytoken } = require('../middleware/auth');
const Base = require('../models/base');

// ✅ GET all inventory items (smart filtering based on user role)
router.get('/', verifytoken, async (req, res) => {
  try {
    let filter = {};

    // Only show items of the user's base if not admin
    if (req.user.role === 'officer' || req.user.role === 'soldier') {
      if (!req.user.base) {
        return res.status(400).json({ success: false, msg: 'Base not assigned to user.' });
      }
      filter.base = req.user.base;
    }

    const items = await InventoryItem.find(filter).populate('base', 'name location');

    res.status(200).json({ success: true, inventory: items });
  } catch (err) {
    console.error('Error fetching inventory:', err);
    res.status(500).json({ success: false, msg: 'Server error while fetching inventory' });
  }
});

// ✅ POST create new item (admin only)
router.post('/', verifytoken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ msg: "Only admin can add items." });

  const { name, serialNumber, type, base, quantity } = req.body;

  try {
    const item = new InventoryItem({ name, serialNumber, type, base, quantity });
    await item.save();
    res.status(201).json({ success: true, msg: "Item added successfully." });
  } catch (err) {
    console.error("Error adding item:", err);
    res.status(500).json({ success: false, msg: "Error adding item." });
  }
});

// ✅ PUT update item (admin only)
router.put('/:id', verifytoken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ msg: "Only admin can update items." });

  try {
    await InventoryItem.findByIdAndUpdate(req.params.id, req.body);
    res.json({ success: true, msg: "Item updated." });
  } catch (err) {
    res.status(500).json({ success: false, msg: "Error updating item." });
  }
});

// ✅ DELETE item (admin only)
router.delete('/:id', verifytoken, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ msg: "Only admin can delete items." });

  try {
    await InventoryItem.findByIdAndDelete(req.params.id);
    res.json({ success: true, msg: "Item deleted." });
  } catch (err) {
    res.status(500).json({ success: false, msg: "Error deleting item." });
  }
  
});

module.exports = router;
