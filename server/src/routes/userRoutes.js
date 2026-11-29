const router = require('express').Router();
const c = require('../controllers/userController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('admin'));
router.get('/', c.list);
router.patch('/:id/role', c.updateRole);
router.delete('/:id', c.remove);

module.exports = router;
