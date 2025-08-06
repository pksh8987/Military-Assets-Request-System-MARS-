const Request = require('../models/Request');
const Inventory = require('../models/inventory');
const User = require('../models/user');


// 1. Soldier - Create request
exports.createRequest = async (req, res) => {
  try {
    const { itemId, quantity = 1, description = '' } = req.body;
    const soldierId = req.user.id;

    const soldier = await User.findById(soldierId);
    if (!soldier) return res.status(404).json({ msg: "Soldier not found" });

    const officer = await User.findOne({ 
      role: 'officer', 
      assignedBase: soldier.assignedBase 
    });
    if (!officer) return res.status(404).json({ msg: "No officer assigned to your base" });

    const request = new Request({
      soldier: soldierId,
      soldierName: soldier.name,
      officer: officer._id,
      item: itemId,
      quantity,
      base: soldier.assignedBase,
      description    // ✅ Add here
    });

    await request.save();

    const populatedRequest = await Request.findById(request._id)
      .populate('item')
      .populate('soldier', 'name')
      .populate('officer', 'name');

    res.status(201).json({ 
      msg: "Request submitted", 
      request: {
        ...populatedRequest.toObject(),
        soldierName: soldier.name
      }
    });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};



// 2. Officer - Approve/Reject request
exports.updateRequestStatus = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { status, rejectionReason = '' } = req.body;

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ msg: "Invalid status" });
    }

    const request = await Request.findById(requestId);
    if (!request) return res.status(404).json({ msg: "Request not found" });
    
    if (request.officer.toString() !== req.user.id) {
      return res.status(403).json({ msg: "Not authorized to update this request" });
    }

    request.status = status;
    if (status === 'rejected') {
      request.rejectionReason = rejectionReason;
    }

    await request.save();
    
    const populatedRequest = await Request.findById(request._id)
      .populate('item')
      .populate('soldier', 'name');

    res.json({ 
      msg: `Request ${status}`, 
      request: {
        ...populatedRequest.toObject(),
        soldierName: request.soldierName // Use the stored soldierName
      }
    });

  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// 3. View own requests (soldier)
exports.getMyRequests = async (req, res) => {
  try {
    const requests = await Request.find({ soldier: req.user.id })
      .populate('item')  // Changed from inventoryItem to item
      .populate('officer', 'name');
    
    // Map through requests to ensure soldierName is included
    const formattedRequests = requests.map(request => ({
      ...request.toObject(),
      soldierName: request.soldierName || 'Unknown Soldier'
    }));
    
    res.json(formattedRequests);
  } catch (err) {
    res.status(500).json({ msg: err.message });
  }
};

// 4. Officer - View requests for approval
exports.getRequestsForOfficer = async (req, res) => {
  try {
    // Check if the user is an officer
    if (req.user.role !== 'officer') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    // Get officer's base from token-authenticated user
    const officer = await User.findById(req.user._id);
    if (!officer || !officer.base) {
      return res.status(400).json({ success: false, message: 'Officer base not found' });
    }

    // Find all requests from users assigned to the same base
    const soldierRequests = await Request.find({ base: officer.base })
      .populate('item', 'name serialNumber')
      .populate('soldier', 'name') // For displaying soldier name
      .sort({ createdAt: -1 });

    // Format with soldier name
    const formatted = soldierRequests.map(req => ({
      _id: req._id,
      item: req.item,
      quantity: req.quantity,
      status: req.status,
      returnStatus: req.returnStatus,
      base: req.base,
      createdAt: req.createdAt,
      updatedAt: req.updatedAt,
      description: req.description,
      rejectionReason: req.rejectionReason,
      officerName: req.officerName,
      soldierName: req.soldierName || 'Unknown',
      returnRequested: req.returnRequested || false,
      returned: req.returned || false
    }));

    res.json({ success: true, requests: formatted });

  } catch (err) {
    console.error('Error fetching officer base requests:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
// PATCH /api/requests/:id/return
exports.returnItem = async (req, res) => {
  const requestId = req.params.id;

  try {
    const request = await Request.findById(requestId).populate('item');
    if (!request || request.status !== 'approved') {
      return res.status(400).json({ message: 'Invalid request or not approved' });
    }

    // Update request
    request.returnStatus = 'returned';
    request.returnDate = new Date();
    await request.save();

    // Update inventory
    const item = request.item;
    item.quantity += request.quantity;
    await item.save();

    res.status(200).json({ message: 'Item returned and inventory updated.' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};


