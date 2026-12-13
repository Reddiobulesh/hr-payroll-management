const express = require('express');
const { ROLES, PERMISSIONS_MATRIX } = require('../config/rbac');
const { authenticate, requirePermission } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.get('/matrix', requirePermission('rbac', 'read'), (req, res) => {
  res.json({
    roles: ROLES,
    matrix: PERMISSIONS_MATRIX,
    currentRole: req.user.role,
  });
});

module.exports = router;
