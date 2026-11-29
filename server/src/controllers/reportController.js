const Order = require('../models/Order');
const { PICKUP_SLOTS } = require('../config/slots');
const { asyncHandler } = require('../utils/AppError');
const { todayStr } = require('../utils/date');

const SOLD = { status: { $ne: 'cancelled' } };

function sinceDate(days) {
  const d = new Date();
  d.setDate(d.getDate() - (days - 1));
  return todayStr(d);
}

const clampDays = (v) => Math.min(Math.max(parseInt(v, 10) || 7, 1), 90);

// GET /api/reports/daily-sales?days=7
exports.dailySales = asyncHandler(async (req, res) => {
  const days = clampDays(req.query.days);
  const rows = await Order.aggregate([
    { $match: { ...SOLD, orderDate: { $gte: sinceDate(days) } } },
    {
      $group: {
        _id: '$orderDate',
        revenue: { $sum: '$total' },
        orders: { $sum: 1 },
        itemsSold: { $sum: { $sum: '$items.qty' } },
      },
    },
    { $sort: { _id: 1 } },
    { $project: { _id: 0, date: '$_id', revenue: 1, orders: 1, itemsSold: 1 } },
  ]);
  res.json({ days, rows });
});

// GET /api/reports/top-items?days=7&limit=5
exports.topItems = asyncHandler(async (req, res) => {
  const days = clampDays(req.query.days);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 50);
  const rows = await Order.aggregate([
    { $match: { ...SOLD, orderDate: { $gte: sinceDate(days) } } },
    { $unwind: '$items' },
    {
      $group: {
        _id: '$items.menuItem',
        name: { $last: '$items.name' },
        quantity: { $sum: '$items.qty' },
        revenue: { $sum: { $multiply: ['$items.qty', '$items.price'] } },
        orders: { $sum: 1 },
      },
    },
    { $sort: { quantity: -1, revenue: -1 } },
    { $limit: limit },
    { $project: { _id: 0, menuItem: '$_id', name: 1, quantity: 1, revenue: 1, orders: 1 } },
  ]);
  res.json({ days, rows });
});

// GET /api/reports/slots?date=YYYY-MM-DD  – orders due per pick-up slot, split by status
exports.slotLoad = asyncHandler(async (req, res) => {
  const date = req.query.date || todayStr();
  const rows = await Order.aggregate([
    { $match: { ...SOLD, orderDate: date } },
    { $group: { _id: { slot: '$pickupSlot', status: '$status' }, count: { $sum: 1 } } },
    {
      $group: {
        _id: '$_id.slot',
        total: { $sum: '$count' },
        byStatus: { $push: { k: '$_id.status', v: '$count' } },
      },
    },
    { $project: { _id: 0, slot: '$_id', total: 1, byStatus: { $arrayToObject: '$byStatus' } } },
  ]);
  const map = Object.fromEntries(rows.map((r) => [r.slot, r]));
  const slots = PICKUP_SLOTS.map((slot) => map[slot] || { slot, total: 0, byStatus: {} });
  res.json({ date, slots });
});

// GET /api/reports/summary  – today's headline numbers
exports.summary = asyncHandler(async (req, res) => {
  const [row] = await Order.aggregate([
    { $match: { orderDate: todayStr() } },
    {
      $group: {
        _id: null,
        totalOrders: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, 1, 0] } },
        revenue: { $sum: { $cond: [{ $ne: ['$status', 'cancelled'] }, '$total', 0] } },
        pending: { $sum: { $cond: [{ $in: ['$status', ['placed', 'preparing']] }, 1, 0] } },
        ready: { $sum: { $cond: [{ $eq: ['$status', 'ready'] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] } },
      },
    },
    { $project: { _id: 0 } },
  ]);
  res.json({ summary: row || { totalOrders: 0, revenue: 0, pending: 0, ready: 0, cancelled: 0 } });
});
