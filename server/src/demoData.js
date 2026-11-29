// Demo accounts + starter menu used by `npm run seed` and SEED_DEMO=true
const users = [
  { name: 'Admin', email: 'admin@canteenq.com', password: 'admin123', role: 'admin' },
  { name: 'Canteen Staff', email: 'staff@canteenq.com', password: 'staff123', role: 'staff' },
  { name: 'Riya Student', email: 'student@canteenq.com', password: 'student123', role: 'student' },
];

const menu = [
  { name: 'Samosa (2 pcs)', price: 20, category: 'Snacks', description: 'Crispy potato samosas with chutney' },
  { name: 'Vada Pav', price: 25, category: 'Snacks', description: 'Mumbai style with dry garlic chutney' },
  { name: 'Veg Sandwich', price: 40, category: 'Snacks', description: 'Grilled, with cheese' },
  { name: 'Masala Dosa', price: 60, category: 'Meals', description: 'With sambar and coconut chutney' },
  { name: 'Veg Thali', price: 90, category: 'Meals', description: 'Rice, 2 rotis, dal, sabzi, salad' },
  { name: 'Chole Bhature', price: 70, category: 'Meals', description: 'Two bhature with spicy chole' },
  { name: 'Veg Fried Rice', price: 65, category: 'Meals', description: '' },
  { name: 'Masala Chai', price: 12, category: 'Beverages', description: '' },
  { name: 'Cold Coffee', price: 45, category: 'Beverages', description: '' },
  { name: 'Fresh Lime Soda', price: 30, category: 'Beverages', description: 'Sweet or salted' },
  { name: 'Gulab Jamun (2 pcs)', price: 30, category: 'Desserts', description: '' },
];

module.exports = { users, menu };
