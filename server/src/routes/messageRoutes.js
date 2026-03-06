const { getChatHistory, getConversations } = require('../controllers/messageController');
const authenticate = require('../middlewares/auth');
const { schemas } = require('../middlewares/validate');

/**
 * Message routes plugin for Fastify.
 * All routes here are protected.
 * @param {import('fastify').FastifyInstance} fastify
 */
async function messageRoutes(fastify) {
    // Apply auth middleware to all routes in this scope
    fastify.addHook('preHandler', authenticate);

    // GET /api/messages/conversations — List conversations
    // ⚠️ Must be registered BEFORE /:userId to avoid conflict
    fastify.get('/conversations', getConversations);

    // GET /api/messages/:userId — Get chat history with a specific user
    fastify.get(
        '/:userId',
        { schema: schemas.chatHistory },
        getChatHistory
    );
}

module.exports = messageRoutes;
