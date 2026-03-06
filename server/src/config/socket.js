const { Server } = require('socket.io');
const Message = require('../models/Message');
const User = require('../models/User');

// Map of userId → socketId for online tracking
const onlineUsers = new Map();

/**
 * Initialize Socket.io server on the Fastify HTTP server.
 *
 * @param {import('fastify').FastifyInstance} fastify
 * @returns {import('socket.io').Server}
 */
const initializeSocket = (fastify) => {
    const io = new Server(fastify.server, {
        cors: {
            origin: true,
            methods: ['GET', 'POST'],
            credentials: true,
        },
        pingTimeout: 60000,
        pingInterval: 25000,
    });

    // --- Authentication middleware for sockets ---
    io.use((socket, next) => {
        try {
            const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];

            if (!token) {
                return next(new Error('Authentication error: Token missing'));
            }

            const decoded = fastify.jwt.verify(token);
            socket.user = decoded;
            next();
        } catch (error) {
            next(new Error('Authentication error: Invalid token'));
        }
    });

    // --- Connection handler ---
    io.on('connection', async (socket) => {
        const userId = socket.user.id;
        const username = socket.user.username;

        console.log(`🟢 User connected: ${username} (${userId})`);

        // Track online user
        onlineUsers.set(userId, socket.id);

        // Update user online status in DB
        await User.findByIdAndUpdate(userId, {
            isOnline: true,
            lastSeen: new Date(),
        });

        // Broadcast online status to all connected clients
        socket.broadcast.emit('userOnline', {
            userId,
            username,
        });

        // Send the list of currently online users to the newly connected client
        socket.emit('onlineUsers', Array.from(onlineUsers.keys()));

        // --- Event: Send Message ---
        socket.on('sendMessage', async (data, callback) => {
            try {
                const { receiverId, content } = data;

                if (!receiverId || !content || !content.trim()) {
                    return callback?.({
                        success: false,
                        message: 'Receiver ID and message content are required',
                    });
                }

                if (content.length > 5000) {
                    return callback?.({
                        success: false,
                        message: 'Message cannot exceed 5000 characters',
                    });
                }

                // Persist message to database
                const message = await Message.create({
                    sender: userId,
                    receiver: receiverId,
                    content: content.trim(),
                });

                // Populate sender/receiver for the response
                const populatedMessage = await Message.findById(message._id)
                    .populate('sender', 'username')
                    .populate('receiver', 'username')
                    .lean();

                // Send to receiver if online
                const receiverSocketId = onlineUsers.get(receiverId);
                if (receiverSocketId) {
                    io.to(receiverSocketId).emit('receiveMessage', populatedMessage);
                }

                // Acknowledge to sender
                callback?.({
                    success: true,
                    message: populatedMessage,
                });
            } catch (error) {
                console.error('❌ Error sending message:', error.message);
                callback?.({
                    success: false,
                    message: 'Failed to send message',
                });
            }
        });

        // --- Event: Typing indicator ---
        socket.on('typing', (data) => {
            const { receiverId } = data;
            const receiverSocketId = onlineUsers.get(receiverId);

            if (receiverSocketId) {
                io.to(receiverSocketId).emit('typing', {
                    userId,
                    username,
                });
            }
        });

        // --- Event: Stop typing indicator ---
        socket.on('stopTyping', (data) => {
            const { receiverId } = data;
            const receiverSocketId = onlineUsers.get(receiverId);

            if (receiverSocketId) {
                io.to(receiverSocketId).emit('stopTyping', {
                    userId,
                    username,
                });
            }
        });

        // --- Event: Mark messages as read ---
        socket.on('markAsRead', async (data) => {
            try {
                const { senderId } = data;

                await Message.updateMany(
                    {
                        sender: senderId,
                        receiver: userId,
                        readAt: null,
                    },
                    { readAt: new Date() }
                );

                // Notify the sender that their messages were read
                const senderSocketId = onlineUsers.get(senderId);
                if (senderSocketId) {
                    io.to(senderSocketId).emit('messagesRead', {
                        readBy: userId,
                    });
                }
            } catch (error) {
                console.error('❌ Error marking messages as read:', error.message);
            }
        });

        // --- Event: Disconnect ---
        socket.on('disconnect', async (reason) => {
            console.log(`🔴 User disconnected: ${username} (${reason})`);

            onlineUsers.delete(userId);

            // Update user offline status in DB
            await User.findByIdAndUpdate(userId, {
                isOnline: false,
                lastSeen: new Date(),
            });

            // Broadcast offline status
            socket.broadcast.emit('userOffline', {
                userId,
                username,
            });
        });
    });

    return io;
};

/**
 * Get the online users map (useful for external modules).
 */
const getOnlineUsers = () => onlineUsers;

module.exports = { initializeSocket, getOnlineUsers };
