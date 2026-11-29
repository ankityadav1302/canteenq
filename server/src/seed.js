// Seeds demo users and a starter menu:  npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const MenuItem = require('./models/MenuItem');
const Order = require('./models/Order');

const { users, menu } = require('./demoData');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany({}), MenuItem.deleteMany({}), Order.deleteMany({})]);
  for (const u of users) await User.create(u); // create() so the bcrypt hook runs
  await MenuItem.insertMany(menu);
  console.log('Seeded users:');
  users.forEach((u) => console.log(`  ${u.role.padEnd(8)} ${u.email} / ${u.password}`));
  console.log(`Seeded ${menu.length} menu items`);
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
