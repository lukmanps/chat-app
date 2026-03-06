const mongoose = require('mongoose');
const Message = require('../models/Message');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

/**
 * @desc    Get chat history between current user and another user (paginated)
 * @route   GET /api/messages/:userId
 * @access  Private
 */
const getChatHistory = async (request, reply) => {
    const { userId } = request.params;
    const currentUserId = request.user.id;
    const page = parseInt(request.query.page) || 1;
    const limit = parseInt(request.query.limit) || 50;
    const skip = (page - 1) * limit;

    // Validate that the target user exists
    if (!mongoose.Types.ObjectId.isValid(userId)) {
        throw ApiError.badRequest('Invalid user ID');
    }

    const targetUser = await User.findById(userId).lean();
    if (!targetUser) {
        throw ApiError.notFound('User not found');
    }

    // Fetch messages between the two users — leverages compound index
    const [messages, totalCount] = await Promise.all([
        Message.find({
            $or: [
                { sender: currentUserId, receiver: userId },
                { sender: userId, receiver: currentUserId },
            ],
        })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate('sender', 'username')
            .populate('receiver', 'username')
            .lean(),

        Message.countDocuments({
            $or: [
                { sender: currentUserId, receiver: userId },
                { sender: userId, receiver: currentUserId },
            ],
        }),
    ]);

    return ApiResponse.success(reply, 'Chat history fetched', {
        messages: messages.reverse(), // Return in chronological order
        pagination: {
            page,
            limit,
            totalCount,
            totalPages: Math.ceil(totalCount / limit),
            hasMore: page * limit < totalCount,
        },
    });
};

/**
 * @desc    Get list of conversations (users the current user has chatted with)
 * @route   GET /api/messages/conversations
 * @access  Private
 */
const getConversations = async (request, reply) => {
    const currentUserId = new mongoose.Types.ObjectId(request.user.id);

    const conversations = await Message.aggregate([
        // Match messages involving the current user
        {
            $match: {
                $or: [{ sender: currentUserId }, { receiver: currentUserId }],
            },
        },
        // Sort by newest first
        { $sort: { createdAt: -1 } },
        // Group by conversation partner
        {
            $group: {
                _id: {
                    $cond: [
                        { $eq: ['$sender', currentUserId] },
                        '$receiver',
                        '$sender',
                    ],
                },
                lastMessage: { $first: '$content' },
                lastMessageAt: { $first: '$createdAt' },
                unreadCount: {
                    $sum: {
                        $cond: [
                            {
                                $and: [
                                    { $eq: ['$receiver', currentUserId] },
                                    { $eq: ['$readAt', null] },
                                ],
                            },
                            1,
                            0,
                        ],
                    },
                },
            },
        },
        // Sort conversations by last message time
        { $sort: { lastMessageAt: -1 } },
        // Lookup user details for the conversation partner
        {
            $lookup: {
                from: 'users',
                localField: '_id',
                foreignField: '_id',
                as: 'user',
                pipeline: [
                    { $project: { username: 1, email: 1, isOnline: 1, lastSeen: 1 } },
                ],
            },
        },
        { $unwind: '$user' },
        // Reshape output
        {
            $project: {
                _id: 0,
                user: 1,
                lastMessage: 1,
                lastMessageAt: 1,
                unreadCount: 1,
            },
        },
    ]);

    return ApiResponse.success(reply, 'Conversations fetched', conversations);
};

module.exports = { getChatHistory, getConversations };
