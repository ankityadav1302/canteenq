const { Server } = require('socket.io');
const { verifyAccessToken } = require('./utils/tokens');

let io;

// Rooms:
//   user:<id>  – a student's own order updates
//   staff      – staff/admin see every new order & status change
function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' },
  });

  // Authenticate every socket with the same JWT access token
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('unauthorized'));
      socket.user = verifyAccessToken(token);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    if (role === 'staff' || role === 'admin') socket.join('staff');
  });

  return io;
}

const emitter = {
  orderCreated(order) {
    if (!io) return;
    io.to('staff').emit('order:new', order);
    io.to(`user:${order.user._id || order.user}`).emit('order:updated', order);
  },
  orderUpdated(order) {
    if (!io) return;
    io.to('staff').emit('order:updated', order);
    io.to(`user:${order.user._id || order.user}`).emit('order:updated', order);
  },
  menuChanged() {
    if (io) io.emit('menu:updated');
  },
};

module.exports = { initSocket, emitter };
