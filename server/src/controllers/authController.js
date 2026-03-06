const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');

/**
 * @desc    Register a new user
 * @route   POST /api/auth/signup
 * @access  Public
 */
const signup = async (request, reply) => {
    const { username, email, password } = request.body;

    // Check if user already exists
    const existingUser = await User.findOne({
        $or: [{ email }, { username }],
    }).lean();

    if (existingUser) {
        const field = existingUser.email === email ? 'Email' : 'Username';
        throw ApiError.conflict(`${field} already exists`);
    }

    // Create user (password hashed via pre-save hook)
    const user = await User.create({ username, email, password });

    // Generate JWT
    const token = request.server.jwt.sign(
        { id: user._id, username: user.username, email: user.email },
        { expiresIn: '7d' }
    );

    return ApiResponse.created(reply, 'User registered successfully', {
        user: {
            id: user._id,
            username: user.username,
            email: user.email,
        },
        token,
    });
};

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (request, reply) => {
    const { email, password } = request.body;

    // Find user with password field included
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
        throw ApiError.unauthorized('Invalid email or password');
    }

    // Compare passwords
    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
        throw ApiError.unauthorized('Invalid email or password');
    }

    // Generate JWT
    const token = request.server.jwt.sign(
        { id: user._id, username: user.username, email: user.email },
        { expiresIn: '7d' }
    );

    // Update online status
    user.isOnline = true;
    await user.save({ validateBeforeSave: false });

    return ApiResponse.success(reply, 'Login successful', {
        user: {
            id: user._id,
            username: user.username,
            email: user.email,
        },
        token,
    });
};

/**
 * @desc    Get current user profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (request, reply) => {
    const user = await User.findById(request.user.id)
        .select('-password')
        .lean();

    if (!user) {
        throw ApiError.notFound('User not found');
    }

    return ApiResponse.success(reply, 'User profile fetched', user);
};

module.exports = { signup, login, getMe };
