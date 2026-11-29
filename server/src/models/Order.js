const mongoose = require('mongoose');

const STATUSES = ['placed', 'preparing', 'ready', 'collected', 'cancelled'];

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    name: { type: String, required: true }, // snapshot at order time
    price: { type: Number, required: true }, // snapshot at order time
    qty: { type: Number, required: true, min: 1, max: 20 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderItemSchema], validate: (v) => v.length > 0 },
    total: { type: Number, required: true, min: 0 },
    tokenNumber: { type: Number, required: true },
    orderDate: { type: String, required: true }, // YYYY-MM-DD, token counter resets daily
    pickupSlot: { type: String, required: true }, // "HH:MM"
    status: { type: String, enum: STATUSES, default: 'placed' },
    note: { type: String, trim: true, maxlength: 200, default: '' },
  },
  { timestamps: true }
);

// One token number per day – also guards against race conditions
orderSchema.index({ orderDate: 1, tokenNumber: 1 }, { unique: true });
orderSchema.index({ orderDate: 1, pickupSlot: 1 });
orderSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Order', orderSchema);
module.exports.STATUSES = STATUSES;
