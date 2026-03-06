/**
 * Standardized API response wrapper.
 * Ensures consistent response format across all endpoints.
 */
class ApiResponse {
    constructor(statusCode, message, data = null) {
        this.success = statusCode >= 200 && statusCode < 300;
        this.message = message;
        this.data = data;
    }

    /**
     * Send the response via Fastify reply.
     * @param {import('fastify').FastifyReply} reply
     */
    send(reply) {
        return reply.status(this.statusCode || 200).send({
            success: this.success,
            message: this.message,
            data: this.data,
        });
    }

    static success(reply, message = 'Success', data = null, statusCode = 200) {
        return reply.status(statusCode).send({
            success: true,
            message,
            data,
        });
    }

    static created(reply, message = 'Created', data = null) {
        return ApiResponse.success(reply, message, data, 201);
    }

    static error(reply, statusCode = 500, message = 'Internal server error') {
        return reply.status(statusCode).send({
            success: false,
            message,
            data: null,
        });
    }
}

module.exports = ApiResponse;
