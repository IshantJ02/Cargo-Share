const express = require('express');
const Message = require('../models/Message');
const Booking = require('../models/Booking');
const { auth } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/messages/conversations
// @desc    Get user's conversations list
router.get('/conversations', auth, async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Get unique conversation partners
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [{ sender: userId }, { receiver: userId }]
        }
      },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$sender', userId] },
              '$receiver',
              '$sender'
            ]
          },
          lastMessage: { $first: '$content' },
          lastMessageTime: { $first: '$createdAt' },
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$receiver', userId] }, { $eq: ['$read', false] }] },
                1,
                0
              ]
            }
          },
          booking: { $first: '$booking' }
        }
      },
      { $sort: { lastMessageTime: -1 } },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'partner'
        }
      },
      { $unwind: '$partner' },
      {
        $project: {
          partner: { name: 1, email: 1, role: 1, avatar: 1, companyDetails: 1 },
          lastMessage: 1,
          lastMessageTime: 1,
          unreadCount: 1,
          booking: 1
        }
      }
    ]);

    res.json({ success: true, data: { conversations } });
  } catch (error) {
    next(error);
  }
});

// @route   GET /api/messages/:bookingId
// @desc    Get chat history for a booking
router.get('/:bookingId', auth, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Booking not found.' } });
    }

    const messages = await Message.find({ booking: req.params.bookingId })
      .populate('sender', 'name avatar role')
      .populate('receiver', 'name avatar role')
      .sort({ createdAt: 1 });

    // Mark messages as read
    await Message.updateMany(
      { booking: req.params.bookingId, receiver: req.user._id, read: false },
      { $set: { read: true, readAt: new Date() } }
    );

    res.json({ success: true, data: { messages } });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
