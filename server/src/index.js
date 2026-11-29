require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { initSocket } = require('./socket');

const PORT = process.env.PORT || 5000;

['MONGO_URI', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'].forEach((k) => {
  if (!process.env[k]) {
    console.error(`Missing env variable ${k} (see .env.example)`);
    process.exit(1);
  }
});

(async () => {
  try {
    await connectDB(process.env.MONGO_URI);
    const server = http.createServer(app);
    initSocket(server);
    server.listen(PORT, () => console.log(`CanteenQ API running on http://localhost:${PORT}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
})();
