import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { setupSocketHandlers } from './socketHandlers.js';

const app = express();
const httpServer = createServer(app);

// Configure CORS for Express
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

// Configure Socket.IO with CORS
const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// API info endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Collaborative Document Editor Server',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/health',
      info: '/'
    }
  });
});

// Setup socket event handlers
setupSocketHandlers(io);

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log('╔════════════════════════════════════════╗');
  console.log('║  Collaborative Editor Server Started  ║');
  console.log('╚════════════════════════════════════════╝');
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🔌 Socket.IO server ready for connections`);
  console.log(`📡 Accepting connections from http://localhost:5173`);
  console.log('\n💡 Press Ctrl+C to stop the server\n');
});
