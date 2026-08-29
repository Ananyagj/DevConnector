require('dotenv').config();

const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { createServer } = require("http");
const { Server } = require("socket.io");

const { conncectdb } = require("./config/database");
const { securityHeaders, simpleRateLimiter, requestSizeLimit, urlencodedSizeLimit } = require("./middlwares/security");

const { authRouter } = require("./Routers/Auth");
const { ProfileRouter } = require("./Routers/profile");
const { RequestRouter } = require("./Routers/sendrequest");
const { getuserrequest } = require("./Routers/getuserrequest");
const { feedRouter } = require("./Routers/feed");
const { messageRouter } = require("./Routers/message");
const { notificationRouter } = require("./Routers/notification");

const app = express();

const PORT = process.env.PORT || 3001;

// ✅ Configure allowed origins for CORS & WebSocket
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:3000",
  "https://devconnect-live.vercel.app",
  "https://devconnect-frontend-1ri7.vercel.app",
  "https://devconnect-frontend-six.vercel.app",
  process.env.FRONTEND_URL
].filter(Boolean); // Remove undefined values

const server = createServer(app);

// ✅ WebSocket configuration with fallback transports for better deployment compatibility
const io = new Server(server, {
  cors: {
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps)
      if (!origin) {
        return callback(null, true);
      }

      // In development, allow all origins
      if (process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }

      // In production, check allowedOrigins
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        console.warn(`⚠️ CORS rejected origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ['websocket', 'polling'], // Fallback for deployment environments
  pingInterval: 25000,
  pingTimeout: 60000,
});

// ✅ Express CORS middleware
const corsOptions = {
  credentials: true,
  optionsSuccessStatus: 200,
};

if (process.env.NODE_ENV !== 'production') {
  corsOptions.origin = true; // Allow all origins in development
} else {
  corsOptions.origin = function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  };
}

app.use(cors(corsOptions));

// ✅ APPLY SECURITY MIDDLEWARE
app.use(securityHeaders);
app.use(simpleRateLimiter());

app.use(requestSizeLimit);
app.use(urlencodedSizeLimit);
app.use(cookieParser());
app.use("/uploads", express.static("uploads"));

app.use("/", authRouter);
app.use("/", ProfileRouter);
app.use("/", RequestRouter);
app.use("/", getuserrequest);
app.use("/", feedRouter);
app.use("/", messageRouter);
app.use("/", notificationRouter);

// Socket.io connection handling
const jwt = require("jsonwebtoken");
const { UserModel } = require("./models/user");
const { MessageModel } = require("./models/message");

const JWT_SECRET = process.env.JWT_SECRET || "DevConnect@2005";
const connectedUsers = {}; // Track online users

// ✅ Socket authentication middleware
io.use(async (socket, next) => {
  try {
    // Try to get token from multiple sources:
    // 1. socket.handshake.auth.token (if frontend sends it)
    // 2. cookies in handshake headers (if browser sends HTTP-only cookies)
    
    let token = socket.handshake.auth.token;
    
    // If no token in auth, try to extract from cookies
    if (!token) {
      const cookies = socket.handshake.headers.cookie;
      if (cookies) {
        // Parse cookies manually
        const cookieArray = cookies.split(';');
        for (let cookie of cookieArray) {
          const [name, value] = cookie.trim().split('=');
          if (name === 'token') {
            token = decodeURIComponent(value);
            break;
          }
        }
      }
    }
    
    if (!token) {
      console.warn("⚠️ No authentication token found in socket handshake");
      return next(new Error("Authentication token is required"));
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await UserModel.findById(decoded.userId);

    if (!user) {
      return next(new Error("User not found"));
    }

    socket.userId = user._id;
    socket.userName = `${user.FirstName} ${user.LastName}`;
    console.log(`✅ Socket authenticated for user: ${socket.userName}`);
    next();
  } catch (err) {
    console.error("❌ Socket auth error:", err.message);
    next(new Error("Authentication failed: " + err.message));
  }
});

io.on('connection', (socket) => {
  const userId = socket.userId.toString();
  const userName = socket.userName;

  console.log(`✅ User connected: ${userName} (ID: ${userId}, Socket: ${socket.id})`);

  // Register user as online
  connectedUsers[userId] = {
    socketId: socket.id,
    userName,
    connectedAt: new Date(),
  };

  // Join user to their personal room
  socket.join(userId);
  
  // Emit user online status to all
  io.emit('user-online', {
    userId,
    userName,
    timestamp: new Date(),
  });

  // Broadcast updated online users list
  io.emit('online-users', Object.keys(connectedUsers));

  // ✅ SEND MESSAGE
  socket.on('send-message', async (data) => {
    try {
      const { toUserId, text } = data;
      const fromUserId = socket.userId;
      const timestamp = new Date();

      console.log(`💬 Message from ${userName} to ${toUserId}: "${text}"`);

      // Save message to database
      const message = new MessageModel({
        fromUserId,
        toUserId,
        text: text.trim(),
        seen: false,
      });

      await message.save();

      // Send message to recipient's room
      io.to(toUserId.toString()).emit('receive-message', {
        _id: message._id,
        fromUserId: fromUserId.toString(),
        toUserId: toUserId.toString(),
        text,
        seen: false,
        createdAt: timestamp,
      });

      // Send confirmation to sender
      socket.emit('message-sent', {
        _id: message._id,
        text,
        createdAt: timestamp,
        success: true,
      });

      console.log(`✅ Message saved and sent to recipient`);
    } catch (err) {
      console.error("Send message error:", err);
      socket.emit('message-error', {
        error: "Failed to send message",
      });
    }
  });

  // ✅ TYPING INDICATOR
  socket.on('user-typing', (data) => {
    const { toUserId } = data;
    io.to(toUserId.toString()).emit('user-typing', {
      userId: socket.userId.toString(),
      userName,
    });
  });

  socket.on('user-stop-typing', (data) => {
    const { toUserId } = data;
    io.to(toUserId.toString()).emit('user-stop-typing', {
      userId: socket.userId.toString(),
    });
  });

  // ✅ READ RECEIPT
  socket.on('mark-message-seen', async (data) => {
    try {
      const { messageIds } = data;

      if (Array.isArray(messageIds) && messageIds.length > 0) {
        await MessageModel.updateMany(
          { _id: { $in: messageIds } },
          { seen: true }
        );

        console.log(`✅ ${messageIds.length} messages marked as seen`);
      }
    } catch (err) {
      console.error("Mark message seen error:", err);
    }
  });

  // ✅ NOTIFICATION - Connection request
  socket.on('send-connection-request', (data) => {
    const { toUserId } = data;
    console.log(`🤝 Connection request from ${userName} to ${toUserId}`);

    io.to(toUserId.toString()).emit('connection-request-received', {
      fromUserId: socket.userId.toString(),
      fromUserName: userName,
      timestamp: new Date(),
    });
  });

  // ✅ NOTIFICATION - Connection accepted
  socket.on('accept-connection', (data) => {
    const { toUserId } = data;

    io.to(toUserId.toString()).emit('connection-accepted', {
      fromUserId: socket.userId.toString(),
      fromUserName: userName,
      timestamp: new Date(),
    });
  });

  // ✅ DISCONNECT
  socket.on('disconnect', () => {
    delete connectedUsers[userId];

    console.log(`⚠️ User disconnected: ${userName} (ID: ${userId})`);

    // Emit user offline status to all
    io.emit('user-offline', {
      userId,
      userName,
      timestamp: new Date(),
    });

    // Broadcast updated online users list
    io.emit('online-users', Object.keys(connectedUsers));
  });
});

// ✅ Export connectedUsers for HTTP endpoint to check online status
app.get("/api/online-users", (req, res) => {
  const onlineUserIds = Object.keys(connectedUsers);
  res.json({
    onlineUsers: onlineUserIds,
    count: onlineUserIds.length,
  });
});


// ✅ Health check endpoint (useful for monitoring services)
app.get("/health", (req, res) => {
  res.status(200).json({
    status: 'OK',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
    port: PORT,
  });
});

// ✅ Root API endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    message: "✅ DevTinder Backend API is running",
    version: "1.0.0",
    environment: process.env.NODE_ENV,
  });
});

// ✅ 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// ✅ Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: {
      message: err.message || 'Internal Server Error',
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    },
  });
});

// ✅ Start server
conncectdb().then(() => {
  console.log("✅ Database connected");
  server.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════╗
║    🚀 DevTinder Server Started         ║
╠════════════════════════════════════════╣
║  Server: Server: running on port ${PORT}    
║  Environment: ${process.env.NODE_ENV || 'development'}
║  WebSocket: Enabled (WebSocket + Poll) ║
╚════════════════════════════════════════╝
    `);
  });
}).catch(err => {
  console.error("❌ Database connection failed:", err.message);
  process.exit(1);
});
