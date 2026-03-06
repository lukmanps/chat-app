const ApiError = require('../utils/ApiError');

/**
 * Creates a validation middleware using Fastify's built-in JSON Schema validation.
 * This wraps schema validation into reusable preHandler hooks.
 *
 * @param {Object} schema - JSON Schema object with optional body, params, querystring keys
 * @returns {Function} Fastify preHandler hook
 */
const validate = (schema) => {
    return {
        schema,
        // Fastify automatically validates and returns 400 on schema violations
    };
};

/**
 * Common validation schemas for reuse across routes.
 */
const schemas = {
    signup: {
        body: {
            type: 'object',
            required: ['username', 'email', 'password'],
            properties: {
                username: {
                    type: 'string',
                    minLength: 3,
                    maxLength: 30,
                },
                email: {
                    type: 'string',
                    format: 'email',
                },
                password: {
                    type: 'string',
                    minLength: 6,
                    maxLength: 128,
                },
            },
            additionalProperties: false,
        },
    },

    login: {
        body: {
            type: 'object',
            required: ['email', 'password'],
            properties: {
                email: {
                    type: 'string',
                    format: 'email',
                },
                password: {
                    type: 'string',
                    minLength: 1,
                },
            },
            additionalProperties: false,
        },
    },

    chatHistory: {
        params: {
            type: 'object',
            required: ['userId'],
            properties: {
                userId: {
                    type: 'string',
                    minLength: 24,
                    maxLength: 24,
                },
            },
        },
        querystring: {
            type: 'object',
            properties: {
                page: { type: 'integer', minimum: 1, default: 1 },
                limit: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
            },
        },
    },

    searchUsers: {
        querystring: {
            type: 'object',
            required: ['q'],
            properties: {
                q: { type: 'string', minLength: 1, maxLength: 50 },
            },
        },
    },
};

module.exports = { validate, schemas };
