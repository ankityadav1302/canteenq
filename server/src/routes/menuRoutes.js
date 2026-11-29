const router = require('express').Router();
const c = require('../controllers/menuController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);
router.get('/', c.list);
router.post('/', authorize('staff', 'admin'), c.create);
router.put('/:id', authorize('staff', 'admin'), c.update);
router.delete('/:id', authorize('staff', 'admin'), c.remove);

module.exports = router;
