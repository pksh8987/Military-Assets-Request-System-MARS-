const express = require('express');
const router = express.Router();
const Request = require('../models/Request');
const User = require('../models/user');
const Inventory = require('../models/inventory'); 
const { verifytoken } = require('../middleware/auth');
const { getRequestsForOfficer } = require('../controllers/requestcontroller');

// Create new request
router.post('/', verifytoken, async (req, res) => {
  try {
    const { item, quantity, base, description =''} = req.body;

    // Verify item exists
    const inventoryItem = await Inventory.findById(item);
    if (!inventoryItem) {
      return res.status(404).json({ success: false, msg: "Item not found" });
    }

    const currentUser = await User.findById(req.user._id).select('name');
    if (!currentUser) {
      return res.status(404).json({ success: false, msg: "User not found" });
    }

    const newRequest = new Request({
      soldier: req.user._id,
      soldierName: currentUser.name,
      item,
      quantity,
      description,
      base: base || currentUser.base,
      status: 'Pending'
    });

    await newRequest.save();

    const response = await Request.findById(newRequest._id)
      .populate('item', 'name serialNumber')
      .lean();

    res.status(201).json({
      success: true,
      request: response
    });

  } catch (err) {
    res.status(500).json({ 
      success: false,
      msg: err.message 
    });
  }
});

// Get all requests for current user
router.get('/', verifytoken, async (req, res) => {
  try {
    let query = {};
    
    // Role-based filtering
    if (req.user.role === 'soldier') {
      query.soldier = req.user._id;
    } 
    else if (req.user.role === 'officer') {
      // Officer can see requests from their base
      query.base = req.user.base;
    }
    // Admin can see all requests (no additional query filters)

    const requests = await Request.find(query)
      .populate('item', 'name serialNumber')
      .populate('soldier', 'name')
      .populate('officer', 'name')
      .sort({ createdAt: -1 })
      .lean();

    // Format response
    const formattedRequests = requests.map(r => ({
      ...r,
      soldierName: r.soldier?.name || r.soldierName,
      officerName: r.officer?.name || r.officerName
    }));

    res.json({
      success: true,
      requests: formattedRequests
    });

  } catch (err) {
    res.status(500).json({ 
      success: false,
      msg: err.message 
    });
  }
});

// Approve/Reject request
// Approve/Reject request
router.put('/:id', verifytoken, async (req, res) => {
  try {
    const { status, rejectionReason } = req.body;

    if (!['Approved', 'Rejected'].includes(status)) {
      return res.status(400).json({ success: false, msg: 'Invalid status' });
    }

    const request = await Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ success: false, msg: 'Request not found' });
    }

    const currentUser = await User.findById(req.user._id).select('name');
    if (!currentUser) {
      return res.status(404).json({ success: false, msg: "Officer not found" });
    }

    // Handle Rejection
    if (status === 'Rejected') {
      if (!rejectionReason?.trim()) {
        return res.status(400).json({ success: false, msg: 'Rejection reason required' });
      }
      request.status = 'Rejected';
      request.rejectionReason = rejectionReason;
    }

    // Handle Approval with Inventory Accountability
    else if (status === 'Approved') {
      const inventoryItem = await Inventory.findById(request.item);
      if (!inventoryItem) {
        return res.status(404).json({ success: false, msg: 'Item not found in inventory' });
      }

      if (inventoryItem.quantity < request.quantity) {
        return res.status(400).json({ success: false, msg: 'Insufficient inventory to approve request' });
      }

      // Deduct quantity
      inventoryItem.quantity -= request.quantity;
      await inventoryItem.save();

      request.status = 'Approved';
      request.rejectionReason = '';
    }

    // Set officer details
    request.officer = req.user._id;
    request.officerName = currentUser.name;

    await request.save();

    const response = await Request.findById(request._id)
      .populate('item', 'name serialNumber')
      .populate('soldier', 'name')
      .lean();

    res.json({
      success: true,
      request: {
        ...response,
        soldierName: response.soldier?.name || response.soldierName,
        officerName: response.officerName,
        description: response.description
      }
    });

  } catch (err) {
    res.status(500).json({
      success: false,
      msg: err.message
    });
  }
});
// Soldier requests return
router.put('/request-return/:id', verifytoken, async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, msg: 'Request not found' });

    if (request.soldier.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, msg: 'Not authorized' });
    }

    if (request.status !== 'Approved') {
      return res.status(400).json({ success: false, msg: 'Only approved requests can request return' });
    }

    if (request.returnRequested || request.returned) {
      return res.status(400).json({ success: false, msg: 'Return already requested or completed' });
    }

    request.returnRequested = true;
    await request.save();

    res.json({ success: true, msg: 'Return request submitted' });
  } catch (err) {
    res.status(500).json({ success: false, msg: err.message });
  }
});
// Officer approves return
router.put('/approve-return/:id', verifytoken, async (req, res) => {
  try {
    if (req.user.role !== 'officer') {
      return res.status(403).json({ success: false, msg: 'Only officers can approve returns' });
    }

    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, msg: 'Request not found' });

    if (request.status !== 'Approved' || !request.returnRequested || request.returned) {
      return res.status(400).json({ success: false, msg: 'Invalid return approval' });
    }

    const item = await Inventory.findById(request.item);
    if (!item) return res.status(404).json({ success: false, msg: 'Inventory item not found' });

    item.quantity += request.quantity;
    await item.save();

    request.returned = true;
    request.returnRequested = false;
    await request.save();

    res.json({ success: true, msg: 'Return approved and inventory updated' });
  } catch (err) {
    res.status(500).json({ success: false, msg: err.message });
  }
});
router.put('/reject-return/:id', verifytoken, async (req, res) => {

  try {
    // Verify officer role
    if (req.user.role !== 'officer') {
      return res.status(403).json({ 
        success: false, 
        msg: 'Only officers can reject returns' 
      });
    }

    // Find the request
    const request = await Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ 
        success: false, 
        msg: 'Request not found' 
      });
    }

    // Validate request state
    if (request.status !== 'Approved' || !request.returnRequested || request.returned) {
      return res.status(400).json({ 
        success: false, 
        msg: 'Invalid return rejection - request not in returnable state' 
      });
    }
    if (!req.body.rejectionReason) {
      return res.status(400).json({
        success: false,
        msg: 'Rejection reason is required'
      });
    }

    // Get rejection reason from body
    const { rejectionReason } = req.body;
    if (!rejectionReason || rejectionReason.trim() === '') {
      return res.status(400).json({ 
        success: false, 
        msg: 'Rejection reason is required' 
      });
    }

    const updatedRequest = await Request.findByIdAndUpdate(
      req.params.id,
      {
        returnRequested: false,
        returnStatus: 'Rejected',
        returnRejectionReason: req.body.rejectionReason, // Store separately
        returnProcessedBy: req.user._id,
        updatedAt: Date.now()
      },
      { new: true }
    );

    res.json({
      success: true,
      msg: 'Return rejected',
      request: updatedRequest
    });
    

    // Update request
    console.log('Updating request with:', {
      returnRejectionReason: req.body.rejectionReason,
      returnStatus: 'Rejected'
    });
    
    request.returnRequested = false;
    request.returnRejectionReason = rejectionReason;
    request.returnStatus = 'Rejected';
    request.returnProcessedBy = req.user._id;
    request.updatedAt = Date.now();
    
    await request.save();

    res.json({ 
      success: true, 
      msg: 'Return request rejected',
      data: {
        requestId: request._id,
        status: request.status,
        returnStatus: request.returnStatus
      }
    });
    res.json({ success: true, request: updated });

  } catch (err) {
    console.error('Error rejecting return:', err);
    res.status(500).json({ 
      success: false, 
      msg: 'Server error while rejecting return',
      error: err.message 
    });
  }
});

router.get('/base', verifytoken, getRequestsForOfficer);


module.exports = router;