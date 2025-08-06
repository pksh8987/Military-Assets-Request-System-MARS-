const express = require('express');
const router = express.Router();
const { createBase, getAllBases } = require('../controllers/basecontroller');
const { verifytoken, requireRole } = require('../middleware/auth');

router.post('/', verifytoken, requireRole(['admin']), createBase);
router.get('/', verifytoken, getAllBases);

module.exports = router;
