import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: ["http://localhost:5173", "http://192.168.0.146:5173"],
    methods: ["GET", "POST"]
  }
});

app.use(cors({
  origin: ["http://localhost:5173", "http://192.168.0.146:5173"],
  credentials: true
}));

// Store connected users with additional metadata
const users = new Map();
const userSessions = new Map(); // Track username -> socketId for duplicate prevention

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join', (data) => {
    const { username, publicKey } = data;
    
    // Check if username is already connected (prevent duplicates)
    if (userSessions.has(username)) {
      const oldSocketId = userSessions.get(username);
      // Disconnect old session
      io.to(oldSocketId).emit('force-disconnect', { 
        reason: 'New login detected' 
      });
      users.delete(oldSocketId);
    }

    // Store user data
    users.set(socket.id, {
      username,
      publicKey,
      socketId: socket.id,
      joinedAt: new Date()
    });
    
    userSessions.set(username, socket.id);

    console.log(`✅ ${username} joined with E2E encryption`);

    // Send updated user list to all clients
    const userList = Array.from(users.values()).map(u => ({
      username: u.username,
      publicKey: u.publicKey
    }));
    
    io.emit('users', userList);
    
    // Notify others about new user
    socket.broadcast.emit('user-joined', { username });
  });

  socket.on('encrypted-message', (data) => {
    const { to, ciphertext, nonce } = data;
    const sender = users.get(socket.id);

    if (!sender) {
      console.log('⚠️ Sender not found');
      return;
    }

    // Find recipient
    const recipient = Array.from(users.values()).find(u => u.username === to);
    
    if (recipient) {
      // Forward encrypted message to recipient
      io.to(recipient.socketId).emit('encrypted-message', {
        from: sender.username,
        ciphertext,
        nonce,
        timestamp: new Date().toISOString()
      });
      
      console.log(`📨 Encrypted message: ${sender.username} → ${to}`);
    } else {
      // Notify sender that recipient is offline
      socket.emit('message-error', {
        error: 'Recipient is offline',
        to
      });
    }
  });

  socket.on('typing', (data) => {
    const { to } = data;
    const sender = users.get(socket.id);
    
    if (sender) {
      const recipient = Array.from(users.values()).find(u => u.username === to);
      if (recipient) {
        io.to(recipient.socketId).emit('user-typing', {
          from: sender.username
        });
      }
    }
  });

  socket.on('disconnect', () => {
    const user = users.get(socket.id);
    if (user) {
      console.log(`❌ ${user.username} disconnected`);
      
      // Remove from both maps
      users.delete(socket.id);
      userSessions.delete(user.username);
      
      // Send updated user list
      const userList = Array.from(users.values()).map(u => ({
        username: u.username,
        publicKey: u.publicKey
      }));
      
      io.emit('users', userList);
      
      // Notify others
      socket.broadcast.emit('user-left', { username: user.username });
    }
  });
});

const PORT = 3000;
httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log('🔐 E2E Encrypted Chat Server');
  console.log('📡 Waiting for connections...');
});