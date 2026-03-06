const User = require('../models/User');
const ApiResponse = require('../utils/ApiResponse');

/**
 * @desc    Get all online users (excluding current user)
 * @route   GET /api/users/online
 * @access  Private
 */
const getOnlineUsers = async (request, reply) => {
    const onlineUsers = await User.find({
        isOnline: true,
        _id: { $ne: request.user.id },
    })
        .select('username email isOnline lastSeen')
        .lean();

    return ApiResponse.success(reply, 'Online users fetched', onlineUsers);
};

/**
 * @desc    Search users by username
 * @route   GET /api/users/search?q=term
 * @access  Private
 */
const searchUsers = async (request, reply) => {
    const { q } = request.query;

    const users = await User.find({
        username: { $regex: q, $options: 'i' },
        _id: { $ne: request.user.id },
    })
        .select('username email isOnline lastSeen')
        .limit(20)
        .lean();

    return ApiResponse.success(reply, 'Users found', users);
};

module.exports = { getOnlineUsers, searchUsers };
