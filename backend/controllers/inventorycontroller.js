const Inventory = require('../models/InventoryItem');

exports.createInventory = async (req, res) => {
  try {
    const { name, quantity, base } = req.body;
    const item = new Inventory({ name, quantity, base });
    await item.save();
    res.status(201).json({success: true, msg: "Inventory item added", item });
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

exports.getInventory = async (req, res) => {
  try {
    let filter = {};

    // If user is an officer or soldier, limit inventory to their base
    if (req.user.role === 'officer' || req.user.role === 'soldier') {
      filter.base = req.user.base; // Ensure req.user.base is populated in auth middleware
    }

    const inventory = await Inventory.find(filter).populate('base', 'name location');

    res.json({ success: true, inventory });
  } catch (err) {
    console.error('Error fetching inventory:', err);
    res.status(500).json({ success: false, msg: 'Server error' });
  }
};
