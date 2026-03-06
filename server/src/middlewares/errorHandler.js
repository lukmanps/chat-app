const ApiError = require('../utils/ApiError');

/**
 * Global error handler for Fastify.
 * Registers as setErrorHandler to catch all thrown errors.
 *
 * @param {import('fastify').FastifyInstance} fastify
 */
const registerErrorHandler = (fastify) => {
    fastify.setErrorHandler((error, request, reply) => {
        // Log error in development
        if (process.env.NODE_ENV !== 'production') {
            request.log.error(error);
        }

        // Handle our custom ApiError
        if (error instanceof ApiError) {
            return reply.status(error.statusCode).send({
                success: false,
                message: error.message,
                data: null,
            });
        }

        // Handle Fastify validation errors (JSON Schema)
        if (error.validation) {
            return reply.status(400).send({
                success: false,
                message: 'Validation error',
                data: error.validation.map((v) => ({
                    field: v.instancePath || v.params?.missingProperty || 'unknown',
                    message: v.message,
                })),
            });
        }

        // Handle Mongoose validation errors
        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map((e) => e.message);
            return reply.status(400).send({
                success: false,
                message: messages.join('. '),
                data: null,
            });
        }

        // Handle Mongoose duplicate key errors
        if (error.code === 11000) {
            const field = Object.keys(error.keyPattern)[0];
            return reply.status(409).send({
                success: false,
                message: `${field} already exists`,
                data: null,
            });
        }

        // Handle JWT errors
        if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
            return reply.status(401).send({
                success: false,
                message: 'Invalid or expired token',
                data: null,
            });
        }

        // Fallback: unexpected errors
        const statusCode = error.statusCode || 500;
        return reply.status(statusCode).send({
            success: false,
            message:
                process.env.NODE_ENV === 'production'
                    ? 'Internal server error'
                    : error.message || 'Internal server error',
            data: null,
        });
    });
};

module.exports = registerErrorHandler;
