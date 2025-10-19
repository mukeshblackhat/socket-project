# Collaborative Document Editor - Backend Server

This is the backend server for the real-time collaborative document editor. It uses **Socket.IO** for WebSocket communication and **Express** for the HTTP server.

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Installation](#installation)
4. [Running the Server](#running-the-server)
5. [API Endpoints](#api-endpoints)
6. [Socket Events](#socket-events)
7. [Data Models](#data-models)
8. [File Structure](#file-structure)
9. [Configuration](#configuration)
10. [Troubleshooting](#troubleshooting)
11. [Development](#development)

---

## Overview

The backend server handles:
- **Real-time WebSocket connections** using Socket.IO
- **Document state management** (in-memory storage)
- **User session management**
- **Broadcasting changes** to all connected clients
- **Room-based document isolation**

**Tech Stack:**
- Node.js v18+
- Express v4.18+
- Socket.IO v4.6+
- CORS support for cross-origin requests

---

## Architecture

```
┌─────────────────────────────────────────┐
│         Express HTTP Server             │
│            (Port 3001)                  │
└──────────────┬──────────────────────────┘
               │
               ▼
┌─────────────────────────────────────────┐
│         Socket.IO Server                │
│    (WebSocket Communication)            │
└──────────────┬──────────────────────────┘
               │
     ┌─────────┴─────────┐
     │                   │
     ▼                   ▼
┌─────────────┐   ┌─────────────┐
│  Document   │   │    User     │
│   Store     │   │   Manager   │
└─────────────┘   └─────────────┘
```

### Components

1. **index.js** - Main server entry point, initializes Express and Socket.IO
2. **socketHandlers.js** - Defines all socket event handlers
3. **documentStore.js** - Manages document state and content
4. **userManager.js** - Manages user sessions and metadata

---

## Installation

### Prerequisites
- Node.js v18.0.0 or higher
- npm v9.0.0 or higher

### Install Dependencies

```bash
cd server
npm install
```

This will install:
- `express` - Web server framework
- `socket.io` - WebSocket library
- `cors` - Cross-origin resource sharing middleware
- `nodemon` (dev) - Auto-restart on file changes

---

## Running the Server

### Development Mode (with auto-restart)

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

### Expected Output

```
╔════════════════════════════════════════╗
║  Collaborative Editor Server Started  ║
╚════════════════════════════════════════╝
🚀 Server running on http://localhost:3001
🔌 Socket.IO server ready for connections
📡 Accepting connections from http://localhost:5173

💡 Press Ctrl+C to stop the server
```

### Server will log:
- Client connections/disconnections
- Document joins
- Text changes
- Server statistics every 30 seconds

---

## API Endpoints

### HTTP Endpoints

#### `GET /`
Returns server information

**Response:**
```json
{
  "name": "Collaborative Document Editor Server",
  "version": "1.0.0",
  "status": "running",
  "endpoints": {
    "health": "/health",
    "info": "/"
  }
}
```

#### `GET /health`
Health check endpoint

**Response:**
```json
{
  "status": "ok",
  "message": "Server is running"
}
```

---

## Socket Events

### Client → Server Events

#### `join-document`
Join a document room

**Payload:**
```javascript
{
  documentId: 'doc-123',      // Document ID to join
  userName: 'John Doe'         // User's display name
}
```

**Server Response:**
- Emits `document-state` to the joining user
- Broadcasts `user-joined` to other users in the room

---

#### `text-change`
Send text changes to the server

**Payload:**
```javascript
{
  documentId: 'doc-123',       // Document ID
  content: 'Updated text...',  // New document content
  cursorPosition: 42           // Cursor position (optional)
}
```

**Server Response:**
- Updates document in storage
- Broadcasts `text-update` to all other users in the room

---

#### `cursor-move`
Send cursor position updates

**Payload:**
```javascript
{
  documentId: 'doc-123',       // Document ID
  position: 42                 // Cursor position
}
```

**Server Response:**
- Broadcasts `cursor-update` to all other users in the room

---

#### `get-stats`
Get server statistics (for debugging)

**Payload:** None

**Server Response:**
- Emits `stats` with document and user information

---

### Server → Client Events

#### `user-info`
Sent when a user connects, provides user metadata

**Payload:**
```javascript
{
  userId: 'user-1234567890-abc123',
  name: 'John Doe',
  color: '#FF6B6B'
}
```

---

#### `document-state`
Sent when a user joins a document, provides initial state

**Payload:**
```javascript
{
  documentId: 'doc-123',
  content: 'The current document content...',
  users: [
    {
      socketId: 'abc123',
      userId: 'user-1',
      name: 'John Doe',
      color: '#FF6B6B',
      cursorPosition: 0,
      joinedAt: '2025-01-15T10:30:00Z'
    }
  ]
}
```

---

#### `text-update`
Broadcast when another user changes text

**Payload:**
```javascript
{
  content: 'Updated text content...',
  userId: 'user-1',
  timestamp: 1705318200000
}
```

---

#### `cursor-update`
Broadcast when another user moves their cursor

**Payload:**
```javascript
{
  userId: 'user-1',
  name: 'John Doe',
  color: '#FF6B6B',
  position: 42
}
```

---

#### `user-joined`
Broadcast when a new user joins the document

**Payload:**
```javascript
{
  userId: 'user-1',
  name: 'John Doe',
  color: '#FF6B6B',
  socketId: 'abc123'
}
```

---

#### `user-left`
Broadcast when a user leaves the document

**Payload:**
```javascript
{
  userId: 'user-1',
  name: 'John Doe'
}
```

---

#### `stats`
Server statistics (response to `get-stats`)

**Payload:**
```javascript
{
  documents: {
    totalDocuments: 2,
    documents: [
      {
        id: 'doc-1',
        userCount: 3,
        contentLength: 1234,
        updatedAt: '2025-01-15T11:45:00Z'
      }
    ]
  },
  users: {
    totalUsers: 5,
    users: [...]
  }
}
```

---

## Data Models

### Document Object

```javascript
{
  id: 'doc-123',                    // Unique document ID
  content: 'Document text...',      // Document content
  users: Map<socketId, UserInfo>,   // Map of connected users
  createdAt: Date,                  // Creation timestamp
  updatedAt: Date                   // Last update timestamp
}
```

### User Object

```javascript
{
  socketId: 'abc123',               // Socket connection ID
  userId: 'user-1234567890-abc',    // Unique user ID
  name: 'John Doe',                 // Display name
  color: '#FF6B6B',                 // User color (for cursor/presence)
  currentDocument: 'doc-123',       // Currently joined document
  connectedAt: Date                 // Connection timestamp
}
```

### User in Document

```javascript
{
  socketId: 'abc123',
  userId: 'user-1',
  name: 'John Doe',
  color: '#FF6B6B',
  cursorPosition: 42,
  joinedAt: Date
}
```

---

## File Structure

```
server/
├── index.js              # Main server entry point
├── socketHandlers.js     # Socket.IO event handlers
├── documentStore.js      # Document state management
├── userManager.js        # User session management
├── package.json          # Dependencies and scripts
└── README.md            # This file
```

### File Descriptions

**index.js**
- Creates Express app
- Initializes HTTP server
- Sets up Socket.IO with CORS
- Defines HTTP endpoints
- Starts the server

**socketHandlers.js**
- Handles all Socket.IO events
- Manages room joins/leaves
- Broadcasts updates to clients
- Logs server activity

**documentStore.js**
- In-memory document storage (Map-based)
- CRUD operations for documents
- User management within documents
- Document cleanup when empty

**userManager.js**
- User session tracking
- Auto-generates user IDs and colors
- Manages user metadata
- Session cleanup on disconnect

---

## Configuration

### Port Configuration

Default port: `3001`

To change the port, set the `PORT` environment variable:

```bash
PORT=4000 npm start
```

Or edit `index.js`:
```javascript
const PORT = process.env.PORT || 3001;
```

### CORS Configuration

By default, the server accepts connections from `http://localhost:5173` (Vite dev server).

To change this, edit `index.js`:

```javascript
// Express CORS
app.use(cors({
  origin: 'http://your-frontend-url.com',
  credentials: true
}));

// Socket.IO CORS
const io = new Server(httpServer, {
  cors: {
    origin: 'http://your-frontend-url.com',
    methods: ['GET', 'POST'],
    credentials: true
  }
});
```

### Storage Configuration

Currently using **in-memory storage** (data is lost on server restart).

For production, replace `documentStore.js` with:
- **MongoDB** for document storage
- **Redis** for fast in-memory caching
- **PostgreSQL** for relational data

---

## Troubleshooting

### Port Already in Use

**Error:** `EADDRINUSE: address already in use :::3001`

**Solution:**
```bash
# Find process using port 3001
lsof -i :3001

# Kill the process
kill -9 <PID>

# Or use a different port
PORT=3002 npm start
```

---

### CORS Errors

**Error:** `Cross-Origin Request Blocked`

**Solution:**
- Ensure frontend URL is in CORS configuration
- Check that frontend is running on the correct port
- Verify `credentials: true` is set

---

### Socket Connection Fails

**Error:** Client cannot connect to server

**Checklist:**
1. Server is running (`npm run dev`)
2. No firewall blocking port 3001
3. Frontend has correct server URL
4. CORS is properly configured

---

### Documents Not Syncing

**Issue:** Changes not appearing for other users

**Debug Steps:**
1. Check server logs for event emissions
2. Verify users are in the same document room
3. Check client-side socket listeners
4. Use `get-stats` event to inspect server state

---

## Development

### Running with Nodemon

Auto-restarts on file changes:

```bash
npm run dev
```

### Debugging

Add debug logs in `socketHandlers.js`:

```javascript
socket.on('text-change', ({ documentId, content }) => {
  console.log('DEBUG:', { documentId, content });
  // ... rest of handler
});
```

### Testing with Multiple Clients

1. Start the server
2. Open multiple browser tabs
3. Connect each to the same document
4. Type in one tab, verify updates in others

### Server Statistics

The server logs statistics every 30 seconds:

```
📊 Server Stats - Documents: 2, Users: 5
```

You can also emit `get-stats` from the client to get detailed stats.

---

## Performance Considerations

### Scaling

For production use:

1. **Database Storage** - Replace in-memory storage with MongoDB/PostgreSQL
2. **Redis Caching** - Cache frequently accessed documents
3. **Load Balancing** - Use Socket.IO Redis adapter for multiple server instances
4. **Rate Limiting** - Prevent abuse with rate limits on events
5. **Compression** - Enable Socket.IO compression for large documents

### Memory Management

Current implementation:
- Documents are cleaned up when all users leave
- User sessions removed on disconnect
- No persistence (data lost on restart)

For production:
- Implement document persistence
- Add cleanup for abandoned documents
- Monitor memory usage

---

## Production Deployment

### Recommended Platforms

- **Railway** - Easy deployment with automatic HTTPS
- **Render** - Free tier available
- **Heroku** - Classic PaaS platform
- **DigitalOcean** - Full control with Droplets
- **AWS/GCP** - Enterprise-grade infrastructure

### Environment Variables

Create a `.env` file:

```env
PORT=3001
NODE_ENV=production
FRONTEND_URL=https://your-frontend.com
```

Update `index.js` to use `.env`:

```bash
npm install dotenv
```

```javascript
import dotenv from 'dotenv';
dotenv.config();

const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
```

---

## Testing

### Manual Testing

```bash
# Terminal 1: Start server
npm run dev

# Terminal 2: Test health endpoint
curl http://localhost:3001/health

# Expected: {"status":"ok","message":"Server is running"}
```

### Socket.IO Client Testing

Use browser console or a tool like **Postman** (supports WebSocket):

```javascript
const socket = io('http://localhost:3001');

socket.on('connect', () => {
  console.log('Connected!');
  socket.emit('join-document', {
    documentId: 'test-doc',
    userName: 'Test User'
  });
});

socket.on('document-state', (data) => {
  console.log('Document state:', data);
});
```

---

## Future Enhancements

- [ ] Add database persistence (MongoDB/PostgreSQL)
- [ ] Implement user authentication (JWT)
- [ ] Add document permissions (read-only, edit)
- [ ] Implement operational transformation for conflict resolution
- [ ] Add rate limiting for socket events
- [ ] Enable Socket.IO compression
- [ ] Add document versioning/history
- [ ] Implement Redis adapter for horizontal scaling
- [ ] Add monitoring and analytics
- [ ] Create admin dashboard

---

## License

MIT License

---

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review server logs for errors
3. Test with `curl` or Postman
4. Check Socket.IO documentation: https://socket.io/docs/

---

**Server Version:** 1.0.0
**Last Updated:** 2025-01-15
