const ApiError = require('../utils/ApiError');

/**
 * Authentication middleware.
 * Validates JWT from the Authorization header and attaches
 * the decoded user payload to `request.user`.
 */
const authenticate = async (request, reply) => {
    try {
        const authHeader = request.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw ApiError.unauthorized('Access token is missing or malformed');
        }

        const token = authHeader.split(' ')[1];

        // Fastify JWT verify — decorated by @fastify/jwt
        const decoded = request.server.jwt.verify(token);
        request.user = decoded;
    } catch (error) {
        if (error instanceof ApiError) throw error;

        throw ApiError.unauthorized('Invalid or expired token');
    }
};

module.exports = authenticate;
