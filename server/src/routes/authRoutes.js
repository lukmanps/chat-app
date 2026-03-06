const { signup, login, getMe } = require('../controllers/authController');
const authenticate = require('../middlewares/auth');
const { schemas } = require('../middlewares/validate');

/**
 * Auth routes plugin for Fastify.
 * @param {import('fastify').FastifyInstance} fastify
 */
async function authRoutes(fastify) {
    // POST /api/auth/signup — Register a new user
    fastify.post(
        '/signup',
        { schema: schemas.signup },
        signup
    );

    // POST /api/auth/login — Login user
    fastify.post(
        '/login',
        { schema: schemas.login },
        login
    );

    // GET /api/auth/me — Get current user profile (protected)
    fastify.get(
        '/me',
        { preHandler: [authenticate] },
        getMe
    );
}

module.exports = authRoutes;
