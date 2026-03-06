const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
    {
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Sender is required'],
            index: true,
        },
        receiver: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: [true, 'Receiver is required'],
            index: true,
        },
        content: {
            type: String,
            required: [true, 'Message content is required'],
            trim: true,
            maxlength: [5000, 'Message cannot exceed 5000 characters'],
        },
        readAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

// --- Compound indexes for efficient chat history queries ---
// Primary: fetching conversation between two users, sorted by time
messageSchema.index({ sender: 1, receiver: 1, createdAt: -1 });

// Unread messages count for a specific receiver
messageSchema.index({ receiver: 1, readAt: 1 });

const Message = mongoose.model('Message', messageSchema);

module.exports = Message;
