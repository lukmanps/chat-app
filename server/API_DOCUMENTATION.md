# Chat App API Documentation

## Base Information

*   **Base URL:** `/api`
*   **Authentication:** All routes (except `/api/auth/signup` and `/api/auth/login`) require a valid JWT token.
*   **Header:** `Authorization: Bearer <your_jwt_token>`

---

## REST Endpoints

### 1. Authentication
*   **Register a new user**
    *   **POST** `/api/auth/signup`
    *   **Body:** `username`, `email`, `password` (based on auth schemas)
*   **Login user**
    *   **POST** `/api/auth/login`
    *   **Body:** `email`, `password` (based on auth schemas)
*   **Get Current User Profile**
    *   **GET** `/api/auth/me`
    *   **Requirement:** Protected (requires JWT token)

### 2. Users
*   **Get Online Users**
    *   **GET** `/api/users/online`
    *   **Requirement:** Protected
*   **Search Users**
    *   **GET** `/api/users/search?q=<term>`
    *   **Query Params:** `q` (The search term, e.g., username)
    *   **Requirement:** Protected

### 3. Messages
*   **List Conversations**
    *   **GET** `/api/messages/conversations`
    *   **Requirement:** Protected
*   **Get Chat History with a User**
    *   **GET** `/api/messages/:userId`
    *   **URL Params:** `userId` (The ID of the user you are chatting with)
    *   **Requirement:** Protected

---

## WebSocket API (Socket.io)

*   **Connection options:**
    ```javascript
    import { io } from "socket.io-client";

    const socket = io('http://your-server-url', {
        auth: {
            token: '<your_jwt_token>' // Passed during handshake
        }
    }); 
    ```

### Events Emitted by Frontend (Client -> Server)

1.  `sendMessage` - Send a message to another user.
    *   **Payload:** `{ receiverId: String, content: String }`
    *   **Acknowledgment (Callback):** Returns an object `{ success: Boolean, message: Object|String }`
2.  `typing` - Notify receiver that you started typing.
    *   **Payload:** `{ receiverId: String }`
3.  `stopTyping` - Notify receiver that you stopped typing.
    *   **Payload:** `{ receiverId: String }`
4.  `markAsRead` - Mark received messages from a specific sender as read.
    *   **Payload:** `{ senderId: String }`

### Events Listened by Frontend (Server -> Client)

1.  `onlineUsers` - Received **immediately after connecting**.
    *   **Payload:** `[userId1, userId2, ...]` (Array of IDs of currently online users)
2.  `userOnline` - Received when another user comes online.
    *   **Payload:** `{ userId: String, username: String }`
3.  `userOffline` - Received when another user disconnects.
    *   **Payload:** `{ userId: String, username: String }`
4.  `receiveMessage` - Received when a new message is sent to you.
    *   **Payload:** Populated message object containing message details, sender `username`, and receiver `username`.
5.  `typing` - Received when another user starts typing.
    *   **Payload:** `{ userId: String, username: String }`
6.  `stopTyping` - Received when another user stops typing.
    *   **Payload:** `{ userId: String, username: String }`
7.  `messagesRead` - Received when your sent messages are read by the receiver.
    *   **Payload:** `{ readBy: String }` (ID of the user who read the messages)
