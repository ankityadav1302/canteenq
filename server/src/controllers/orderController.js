const mongoose = require('mongoose');
const Order = require('../models/Order');
const MenuItem = require('../models/MenuItem');
const { PICKUP_SLOTS, MAX_ORDERS_PER_SLOT } = require('../config/slots');
const { AppError, asyncHandler } = require('../utils/AppError');
const { todayStr } = require('../utils/date');
const { emitter } = require('../socket');

// Allowed status transitions for staff
const NEXT_STATUS = {
  placed: ['preparing', 'cancelled'],
  preparing: ['ready'],
  ready: ['collected'],
  collected: [],
  cancelled: [],
};

const ACTIVE = ['placed', 'preparing', 'ready'];

// A slot is bookable if it is later than the current time (today)
function isSlotOpen(slot, now = new Date()) {
  const [h, m] = slot.split(':').map(Number);
  return h * 60 + m > now.getHours() * 60 + now.getMinutes();
}

async function slotCounts(date) {
  const rows = await Order.aggregate([
    { $match: { orderDate: date, status: { $ne: 'cancelled' } } },
    { $group: { _id: '$pickupSlot', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id, r.count]));
}

// GET /api/orders/slots  – today's slots with how many orders are due in each
exports.slots = asyncHandler(async (req, res) => {
  const date = todayStr();
  const counts = await slotCounts(date);
  const slots = PICKUP_SLOTS.map((time) => {
    const count = counts[time] || 0;
    return {
      time,
      count,
      capacity: MAX_ORDERS_PER_SLOT,
      open: isSlotOpen(time) && count < MAX_ORDERS_PER_SLOT,
    };
  });
  res.json({ date, slots });
});

// POST /api/orders  (student)  { items: [{ menuItem, qty }], pickupSlot, note }
exports.create = asyncHandler(async (req, res) => {
  const { items, pickupSlot, note = '' } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) throw new AppError('Cart is empty');
  if (!PICKUP_SLOTS.includes(pickupSlot)) throw new AppError('Invalid pick-up slot');
  if (!isSlotOpen(pickupSlot)) throw new AppError('That pick-up slot has already passed');

  // Merge duplicate lines and validate quantities
  const qtyById = new Map();
  for (const line of items) {
    const qty = Number(line?.qty);
    if (!mongoose.isValidObjectId(line?.menuItem)) throw new AppError('Invalid menu item');
    if (!Number.isInteger(qty) || qty < 1 || qty > 20) throw new AppError('Quantity must be 1–20');
    qtyById.set(String(line.menuItem), (qtyById.get(String(line.menuItem)) || 0) + qty);
  }

  // Prices come from the DB, never from the client
  const menuItems = await MenuItem.find({ _id: { $in: [...qtyById.keys()] } });
  if (menuItems.length !== qtyById.size) throw new AppError('Some items no longer exist');
  const unavailable = menuItems.filter((m) => !m.isAvailable);
  if (unavailable.length) {
    throw new AppError(`Not available right now: ${unavailable.map((m) => m.name).join(', ')}`);
  }

  const orderItems = menuItems.map((m) => ({
    menuItem: m._id, name: m.name, price: m.price, qty: qtyById.get(String(m._id)),
  }));
  const total = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);

  const orderDate = todayStr();
  const count = await Order.countDocuments({ orderDate, pickupSlot, status: { $ne: 'cancelled' } });
  if (count >= MAX_ORDERS_PER_SLOT) throw new AppError('That slot is full, please pick another', 409);

  // Daily token number: last token + 1. The unique index (orderDate, tokenNumber)
  // makes concurrent orders retry instead of sharing a token.
  let order;
  for (let attempt = 0; attempt < 5 && !order; attempt += 1) {
    const last = await Order.findOne({ orderDate }).sort({ tokenNumber: -1 }).select('tokenNumber');
    const tokenNumber = (last?.tokenNumber || 0) + 1;
    try {
      order = await Order.create({
        user: req.user.id, items: orderItems, total, tokenNumber, orderDate, pickupSlot, note,
      });
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
  if (!order) throw new AppError('Could not generate a token, please retry', 503);

  await order.populate('user', 'name email');
  emitter.orderCreated(order);
  res.status(201).json({ order });
});

// GET /api/orders/my  (student – own history)
exports.myOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user.id }).sort({ createdAt: -1 }).limit(100);
  res.json({ orders });
});

// PATCH /api/orders/:id/cancel  (student – only while still "placed")
exports.cancelOwn = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user.id });
  if (!order) throw new AppError('Order not found', 404);
  if (order.status !== 'placed') throw new AppError('Order is already being prepared');
  order.status = 'cancelled';
  await order.save();
  await order.populate('user', 'name email');
  emitter.orderUpdated(order);
  res.json({ order });
});

// GET /api/orders  (staff)  ?date=YYYY-MM-DD&status=placed&slot=11:00
exports.list = asyncHandler(async (req, res) => {
  const filter = { orderDate: req.query.date || todayStr() };
  if (req.query.status === 'active') filter.status = { $in: ACTIVE };
  else if (req.query.status) filter.status = req.query.status;
  if (req.query.slot) filter.pickupSlot = req.query.slot;

  const orders = await Order.find(filter)
    .populate('user', 'name email')
    .sort({ pickupSlot: 1, tokenNumber: 1 });
  res.json({ orders });
});

// PATCH /api/orders/:id/status  (staff)  { status }
exports.updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);
  if (!NEXT_STATUS[order.status].includes(status)) {
    throw new AppError(`Cannot move order from "${order.status}" to "${status}"`);
  }
  order.status = status;
  await order.save();
  await order.populate('user', 'name email');
  emitter.orderUpdated(order);
  res.json({ order });
});
