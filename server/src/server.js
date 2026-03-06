require('dotenv').config();

const fastify = require('fastify')({
    logger: {
        level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
        transport:
            process.env.NODE_ENV !== 'production'
                ? { target: 'pino-pretty', options: { colorize: true } }
                : undefined,
    },
});

const cors = require('@fastify/cors');
const jwt = require('@fastify/jwt');

const connectDB = require('./config/db');
const registerErrorHandler = require('./middlewares/errorHandler');
const { initializeSocket } = require('./config/socket');

// --- Route imports ---
const authRoutes = require('./routes/authRoutes');
const messageRoutes = require('./routes/messageRoutes');
const userRoutes = require('./routes/userRoutes');

/**
 * Bootstrap the Fastify application.
 */
const start = async () => {
    try {
        // --- Register plugins ---
        await fastify.register(cors, {
            origin: true,
            credentials: true,
        });

        await fastify.register(jwt, {
            secret: process.env.JWT_SECRET,
            sign: { expiresIn: '7d' },
        });

        // --- Register global error handler ---
        registerErrorHandler(fastify);

        // --- Connect to MongoDB ---
        await connectDB();

        // --- Register routes ---
        await fastify.register(authRoutes, { prefix: '/api/auth' });
        await fastify.register(messageRoutes, { prefix: '/api/messages' });
        await fastify.register(userRoutes, { prefix: '/api/users' });

        // --- Health check ---
        fastify.get('/api/health', async () => ({
            success: true,
            message: 'Server is running',
            timestamp: new Date().toISOString(),
        }));

        // --- Start HTTP server ---
        const PORT = process.env.PORT || 5000;
        await fastify.listen({ port: PORT });

        // --- Initialize Socket.io AFTER server starts ---
        initializeSocket(fastify);

        console.log(`🚀 Server running on port ${PORT}`);
    } catch (error) {
        fastify.log.error(error);
        process.exit(1);
    }
};

// --- Graceful shutdown ---
const gracefulShutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    try {
        await fastify.close();
        console.log('✅ Server closed');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error during shutdown:', error);
        process.exit(1);
    }
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Unhandled rejections
process.on('unhandledRejection', (reason) => {
    console.error('❌ Unhandled Rejection:', reason);
    process.exit(1);
});

// --- Start the server ---
start();
