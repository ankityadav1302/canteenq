const router = require('express').Router();
const c = require('../controllers/reportController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect, authorize('staff', 'admin'));
router.get('/summary', c.summary);
router.get('/daily-sales', c.dailySales);
router.get('/top-items', c.topItems);
router.get('/slots', c.slotLoad);

module.exports = router;
