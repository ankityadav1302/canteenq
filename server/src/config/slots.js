// Pick-up time slots offered to students (24h "HH:MM").
// Edit this list to match the canteen's timings.
const PICKUP_SLOTS = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '12:00', '12:30', '13:00', '13:30', '14:00', '14:30',
  '15:00', '15:30', '16:00', '16:30', '17:00',
];

// Max orders allowed in a single slot (prevents overload at the counter)
const MAX_ORDERS_PER_SLOT = 25;

module.exports = { PICKUP_SLOTS, MAX_ORDERS_PER_SLOT };
