const Base = require('../models/base');

// POST /api/bases — Create new base
const createBase = async (req, res) => {
  try {
    const { name, location } = req.body;

    if (!name || !location) {
      return res.status(400).json({ msg: 'Base name and location are required.' });
    }

    const existing = await Base.findOne({ name });
    if (existing) {
      return res.status(400).json({ msg: 'Base with this name already exists.' });
    }

    const newBase = new Base({ name, location });
    await newBase.save();

    res.status(201).json({ success: true, msg: 'Base created successfully.', base: newBase });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: 'Server error while creating base.' });
  }
};

// GET /api/bases — List all bases
const getAllBases = async (req, res) => {
  try {
    const bases = await Base.find();
    res.json(bases);
  } catch (err) {
    res.status(500).json({ msg: 'Failed to fetch bases.' });
  }
};

module.exports = { createBase, getAllBases };
