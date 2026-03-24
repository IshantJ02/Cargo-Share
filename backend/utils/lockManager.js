const cron = require('node-cron');
const Booking = require('../models/Booking');
const Container = require('../models/Container');

let io = null;

function initLockManager(socketIo) {
  io = socketIo;

  // Run every 60 seconds — find and release expired locks
  cron.schedule('* * * * *', async () => {
    try {
      const expiredBookings = await Booking.find({
        status: 'locked',
        lockedUntil: { $lt: new Date() }
      });

      for (const booking of expiredBookings) {
        await releaseBookingLock(booking);
      }

      if (expiredBookings.length > 0) {
        console.log(`[LockManager] Released ${expiredBookings.length} expired locks`);
      }
    } catch (error) {
      console.error('[LockManager] Error releasing expired locks:', error.message);
    }
  });

  console.log('[LockManager] Cron job initialized — checking locks every 60s');
}

async function releaseBookingLock(booking) {
  try {
    // Mark booking as expired
    booking.status = 'expired';
    await booking.save();

    // Restore container space
    const container = await Container.findById(booking.container);
    if (container) {
      // Restore grid cells
      for (const cell of booking.gridCells) {
        if (container.grid.cells[cell.row] && container.grid.cells[cell.row][cell.col] === 'locked') {
          container.grid.cells[cell.row][cell.col] = 'available';
        }
      }
      container.markModified('grid.cells');
      container.availableSpace += booking.bookedSpace;
      await container.save();

      // Emit real-time update
      if (io) {
        io.to(`container:${container._id}`).emit('container:updated', {
          containerId: container._id,
          availableSpace: container.availableSpace,
          grid: container.grid,
          pricePerUnit: container.pricePerUnit
        });
      }
    }
  } catch (error) {
    console.error('[LockManager] Error releasing lock for booking:', booking._id, error.message);
  }
}

/**
 * Schedule a backup timeout for a specific booking lock.
 * This runs in addition to the cron job for near-real-time expiry.
 */
function scheduleBackupRelease(booking, delayMs = 5 * 60 * 1000) {
  setTimeout(async () => {
    try {
      const freshBooking = await Booking.findById(booking._id);
      if (freshBooking && freshBooking.status === 'locked') {
        await releaseBookingLock(freshBooking);
        console.log(`[LockManager] Backup timeout released lock for booking: ${booking._id}`);
      }
    } catch (error) {
      console.error('[LockManager] Backup release error:', error.message);
    }
  }, delayMs);
}

module.exports = { initLockManager, releaseBookingLock, scheduleBackupRelease };
