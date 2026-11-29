const router = require('express').Router();
const c = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

// student
router.get('/slots', c.slots);
router.post('/', authorize('student'), c.create);
router.get('/my', c.myOrders);
router.patch('/:id/cancel', authorize('student'), c.cancelOwn);

// staff
router.get('/', authorize('staff', 'admin'), c.list);
router.patch('/:id/status', authorize('staff', 'admin'), c.updateStatus);

module.exports = router;
