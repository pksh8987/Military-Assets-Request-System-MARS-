const express = require('express');
const router = express.Router();
const {verifytoken} = require('../middleware/auth');
const { getRequestsForOfficer } = require('../controllers/requestcontroller');

// Officer: Get all requests from soldiers of same base
router.get('/base', verifytoken, getRequestsForOfficer);

module.exports = router;
