const MenuItem = require('../models/MenuItem');
const { CATEGORIES } = require('../models/MenuItem');
const { AppError, asyncHandler } = require('../utils/AppError');
const { emitter } = require('../socket');

const pick = (body) => {
  const out = {};
  ['name', 'description', 'price', 'category', 'isAvailable'].forEach((k) => {
    if (body[k] !== undefined) out[k] = body[k];
  });
  return out;
};

// GET /api/menu  (students see only available items unless ?all=true for staff)
exports.list = asyncHandler(async (req, res) => {
  const isStaff = ['staff', 'admin'].includes(req.user.role);
  const filter = isStaff && req.query.all === 'true' ? {} : { isAvailable: true };
  const items = await MenuItem.find(filter).sort({ category: 1, name: 1 });
  res.json({ items, categories: CATEGORIES });
});

// POST /api/menu  (staff)
exports.create = asyncHandler(async (req, res) => {
  const item = await MenuItem.create(pick(req.body || {}));
  emitter.menuChanged();
  res.status(201).json({ item });
});

// PUT /api/menu/:id  (staff)
exports.update = asyncHandler(async (req, res) => {
  const item = await MenuItem.findByIdAndUpdate(req.params.id, pick(req.body || {}), {
    new: true,
    runValidators: true,
  });
  if (!item) throw new AppError('Menu item not found', 404);
  emitter.menuChanged();
  res.json({ item });
});

// DELETE /api/menu/:id  (staff)
exports.remove = asyncHandler(async (req, res) => {
  const item = await MenuItem.findByIdAndDelete(req.params.id);
  if (!item) throw new AppError('Menu item not found', 404);
  emitter.menuChanged();
  res.json({ message: 'Deleted' });
});
