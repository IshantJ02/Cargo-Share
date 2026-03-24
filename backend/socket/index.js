const Message = require('../models/Message');
const jwt = require('jsonwebtoken');

function initSocket(io) {
  // Auth middleware for sockets
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] User connected: ${socket.userId}`);

    // Join user's personal room
    socket.join(`user:${socket.userId}`);

    // ─── Container Space Sync ───────────────────────────
    socket.on('container:join', (containerId) => {
      socket.join(`container:${containerId}`);
      console.log(`[Socket] User ${socket.userId} watching container ${containerId}`);
    });

    socket.on('container:leave', (containerId) => {
      socket.leave(`container:${containerId}`);
    });

    // ─── Chat ───────────────────────────────────────────
    socket.on('chat:join_room', (bookingId) => {
      socket.join(`chat:${bookingId}`);
      console.log(`[Socket] User ${socket.userId} joined chat ${bookingId}`);
    });

    socket.on('chat:send_message', async (data) => {
      try {
        const { receiverId, bookingId, content } = data;

        // Persist message
        const message = await Message.create({
          sender: socket.userId,
          receiver: receiverId,
          booking: bookingId,
          content
        });

        const populated = await Message.findById(message._id)
          .populate('sender', 'name avatar role')
          .populate('receiver', 'name avatar role');

        // Broadcast to chat room
        io.to(`chat:${bookingId}`).emit('chat:receive_message', populated);

        // Also notify receiver directly
        io.to(`user:${receiverId}`).emit('chat:new_message', {
          message: populated,
          bookingId
        });
      } catch (error) {
        socket.emit('chat:error', { message: 'Failed to send message.' });
      }
    });

    socket.on('chat:typing', (data) => {
      const { bookingId } = data;
      socket.to(`chat:${bookingId}`).emit('chat:typing', {
        userId: socket.userId,
        bookingId
      });
    });

    socket.on('chat:stop_typing', (data) => {
      const { bookingId } = data;
      socket.to(`chat:${bookingId}`).emit('chat:stop_typing', {
        userId: socket.userId,
        bookingId
      });
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] User disconnected: ${socket.userId}`);
    });
  });
}

module.exports = { initSocket };
