const { getOnlineUsers, searchUsers } = require('../controllers/userController');
const authenticate = require('../middlewares/auth');
const { schemas } = require('../middlewares/validate');

/**
 * User routes plugin for Fastify.
 * All routes here are protected.
 * @param {import('fastify').FastifyInstance} fastify
 */
async function userRoutes(fastify) {
    // Apply auth middleware to all routes in this scope
    fastify.addHook('preHandler', authenticate);

    // GET /api/users/online — Get all online users
    fastify.get('/online', getOnlineUsers);

    // GET /api/users/search?q=term — Search users
    fastify.get(
        '/search',
        { schema: schemas.searchUsers },
        searchUsers
    );
}

module.exports = userRoutes;
