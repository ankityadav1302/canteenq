require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { initSocket } = require('./socket');
const User = require('./models/User');
const MenuItem = require('./models/MenuItem');

const PORT = process.env.PORT || 5000;

['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'].forEach((k) => {
  if (!process.env[k]) {
    console.error(`Missing env variable ${k} (see .env.example)`);
    process.exit(1);
  }
});

(async () => {
  try {
    let mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      // No external database configured (e.g. a quick demo deploy):
      // start an embedded MongoDB. Data is lost when the server restarts.
      const { MongoMemoryServer } = require('mongodb-memory-server');
      const mem = await MongoMemoryServer.create();
      mongoUri = mem.getUri('canteenq');
      process.env.SEED_DEMO = 'true';
      console.log('MONGO_URI not set – using embedded MongoDB (data resets on restart)');
    }
    await connectDB(mongoUri);

    // On a fresh deployment, SEED_DEMO=true adds the demo accounts and menu
    // (only when the database has no users, so real data is never touched)
    if (process.env.SEED_DEMO === 'true' && (await User.estimatedDocumentCount()) === 0) {
      const { users, menu } = require('./demoData');
      for (const u of users) await User.create(u);
      await MenuItem.insertMany(menu);
      console.log('Empty database – demo users and menu seeded');
    }

    const server = http.createServer(app);
    initSocket(server);
    server.listen(PORT, () => console.log(`CanteenQ API running on http://localhost:${PORT}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
})();
