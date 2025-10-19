# Real-Time Collaborative Document Editor - Implementation Guide

## Table of Contents
1. [Project Overview](#project-overview)
2. [Architecture Design](#architecture-design)
3. [Technology Stack](#technology-stack)
4. [Project Structure](#project-structure)
5. [Backend Implementation](#backend-implementation)
6. [Frontend Implementation](#frontend-implementation)
7. [Socket Event Flow](#socket-event-flow)
8. [Step-by-Step Implementation](#step-by-step-implementation)
9. [Running the Application](#running-the-application)
10. [Testing](#testing)
11. [Troubleshooting](#troubleshooting)
12. [Future Enhancements](#future-enhancements)

---

## Project Overview

### What We're Building
A real-time collaborative document editor where multiple users can:
- Edit the same document simultaneously
- See each other's changes instantly
- View live cursor positions of other users
- See who's currently editing (presence system)
- Join different document rooms

### Why This Project?
- Learn WebSocket communication patterns
- Understand real-time state synchronization
- Practice handling concurrent user interactions
- Build a practical, impressive portfolio project

### Key Learning Outcomes
- Socket.IO client-server communication
- React hooks for real-time data
- Event-driven architecture
- Conflict resolution basics
- Room-based socket management

---

## Architecture Design

### High-Level Architecture

```
┌─────────────────┐         WebSocket          ┌─────────────────┐
│                 │◄──────────────────────────►│                 │
│  React Client   │     Socket.IO Protocol     │  Node.js Server │
│   (Port 5173)   │                            │   (Port 3001)   │
│                 │                            │                 │
└─────────────────┘                            └─────────────────┘
        │                                               │
        │                                               │
   ┌────▼────┐                                    ┌────▼────┐
   │ Editor  │                                    │Document │
   │Component│                                    │ Store   │
   └─────────┘                                    └─────────┘
```

### Communication Flow

```
User Types in Editor
      │
      ▼
Local State Updates (Optimistic Update)
      │
      ▼
Emit 'text-change' Event to Server
      │
      ▼
Server Receives Event
      │
      ▼
Server Updates Document State
      │
      ▼
Server Broadcasts to All Users in Room (except sender)
      │
      ▼
Other Clients Receive 'text-update' Event
      │
      ▼
Other Clients Update Their Editor
```

### Data Models

#### Document Object
```javascript
{
  id: 'doc-123',
  content: 'The document text content...',
  users: [
    {
      socketId: 'abc123',
      userId: 'user-1',
      name: 'John Doe',
      color: '#FF5733',
      cursorPosition: 42
    }
  ],
  createdAt: '2025-01-15T10:30:00Z',
  updatedAt: '2025-01-15T11:45:00Z'
}
```

#### Socket Event Payloads
```javascript
// join-document
{
  documentId: 'doc-123',
  userId: 'user-1',
  userName: 'John Doe'
}

// text-change
{
  documentId: 'doc-123',
  content: 'Updated text...',
  timestamp: 1705318200000
}

// cursor-move
{
  documentId: 'doc-123',
  userId: 'user-1',
  position: 42
}
```

---

## Technology Stack

### Backend
- **Node.js** (v18+) - JavaScript runtime
- **Express** (v4.18+) - Web server framework
- **Socket.IO** (v4.6+) - WebSocket library
- **CORS** - Cross-origin resource sharing
- **Nodemon** - Development auto-reload

### Frontend
- **React** (v19.1+) - UI library
- **Vite** (v7.1+) - Build tool
- **Socket.IO Client** (v4.6+) - WebSocket client
- **CSS3** - Styling

### Development Tools
- **ESLint** - Code linting
- **npm** - Package management

---

## Project Structure

```
socket-project/
│
├── server/                      # Backend server
│   ├── index.js                # Main server entry point
│   ├── socketHandlers.js       # Socket event handlers
│   ├── documentStore.js        # In-memory document storage
│   ├── userManager.js          # User presence management
│   ├── package.json            # Server dependencies
│   └── .env                    # Environment variables (optional)
│
├── src/                         # Frontend React app
│   ├── components/
│   │   ├── Editor.jsx          # Main editor component
│   │   ├── UserList.jsx        # Active users sidebar
│   │   ├── RemoteCursors.jsx   # Other users' cursors
│   │   ├── ConnectionStatus.jsx # Socket connection indicator
│   │   └── DocumentSelector.jsx # Document room selector
│   │
│   ├── hooks/
│   │   ├── useSocket.js        # Socket connection hook
│   │   ├── useDocument.js      # Document state hook
│   │   └── usePresence.js      # User presence hook
│   │
│   ├── utils/
│   │   ├── socketEvents.js     # Event name constants
│   │   └── colorGenerator.js   # Generate user colors
│   │
│   ├── App.jsx                 # Root component
│   ├── App.css                 # App styles
│   └── main.jsx                # React entry point
│
├── package.json                 # Root package.json
├── vite.config.js              # Vite configuration
├── IMPLEMENTATION_GUIDE.md     # This file
└── README.md                   # Project README
```

---

## Backend Implementation

### Step 1: Server Setup

#### File: `server/package.json`
```json
{
  "name": "collaborative-editor-server",
  "version": "1.0.0",
  "type": "module",
  "main": "index.js",
  "scripts": {
    "start": "node index.js",
    "dev": "nodemon index.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "socket.io": "^4.6.1",
    "cors": "^2.8.5"
  },
  "devDependencies": {
    "nodemon": "^3.0.2"
  }
}
```

#### File: `server/index.js`
```javascript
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

// Setup socket event handlers
setupSocketHandlers(io);

const PORT = process.env.PORT || 3001;

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🔌 Socket.IO server ready for connections`);
});
```

### Step 2: Document Storage

#### File: `server/documentStore.js`
```javascript
// In-memory document storage
// In production, use a database like MongoDB or PostgreSQL

class DocumentStore {
  constructor() {
    this.documents = new Map();
  }

  // Get or create a document
  getDocument(documentId) {
    if (!this.documents.has(documentId)) {
      this.documents.set(documentId, {
        id: documentId,
        content: '',
        users: new Map(), // socketId -> user info
        createdAt: new Date(),
        updatedAt: new Date()
      });
    }
    return this.documents.get(documentId);
  }

  // Update document content
  updateContent(documentId, content) {
    const doc = this.getDocument(documentId);
    doc.content = content;
    doc.updatedAt = new Date();
    return doc;
  }

  // Add user to document
  addUser(documentId, socketId, userInfo) {
    const doc = this.getDocument(documentId);
    doc.users.set(socketId, {
      socketId,
      userId: userInfo.userId,
      name: userInfo.name,
      color: userInfo.color,
      cursorPosition: 0,
      joinedAt: new Date()
    });
    return doc;
  }

  // Remove user from document
  removeUser(documentId, socketId) {
    const doc = this.documents.get(documentId);
    if (doc) {
      doc.users.delete(socketId);
      // Clean up empty documents
      if (doc.users.size === 0) {
        this.documents.delete(documentId);
      }
    }
  }

  // Update user cursor position
  updateCursor(documentId, socketId, position) {
    const doc = this.documents.get(documentId);
    if (doc && doc.users.has(socketId)) {
      doc.users.get(socketId).cursorPosition = position;
    }
  }

  // Get all users in a document
  getUsers(documentId) {
    const doc = this.documents.get(documentId);
    return doc ? Array.from(doc.users.values()) : [];
  }

  // Get document stats
  getStats() {
    return {
      totalDocuments: this.documents.size,
      documents: Array.from(this.documents.values()).map(doc => ({
        id: doc.id,
        userCount: doc.users.size,
        contentLength: doc.content.length,
        updatedAt: doc.updatedAt
      }))
    };
  }
}

export const documentStore = new DocumentStore();
```

### Step 3: User Management

#### File: `server/userManager.js`
```javascript
// Generate random color for user
const generateColor = () => {
  const colors = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A',
    '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E2',
    '#F8B739', '#52B788', '#E76F51', '#2A9D8F'
  ];
  return colors[Math.floor(Math.random() * colors.length)];
};

// Generate user ID
const generateUserId = () => {
  return `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Track user sessions
class UserManager {
  constructor() {
    this.users = new Map(); // socketId -> user info
  }

  // Create or get user
  createUser(socketId, userName = null) {
    if (!this.users.has(socketId)) {
      const user = {
        socketId,
        userId: generateUserId(),
        name: userName || `Anonymous ${Math.floor(Math.random() * 1000)}`,
        color: generateColor(),
        currentDocument: null,
        connectedAt: new Date()
      };
      this.users.set(socketId, user);
      return user;
    }
    return this.users.get(socketId);
  }

  // Get user by socket ID
  getUser(socketId) {
    return this.users.get(socketId);
  }

  // Update user's current document
  setUserDocument(socketId, documentId) {
    const user = this.users.get(socketId);
    if (user) {
      user.currentDocument = documentId;
    }
  }

  // Remove user
  removeUser(socketId) {
    this.users.delete(socketId);
  }

  // Get all users
  getAllUsers() {
    return Array.from(this.users.values());
  }

  // Get stats
  getStats() {
    return {
      totalUsers: this.users.size,
      users: this.getAllUsers()
    };
  }
}

export const userManager = new UserManager();
```

### Step 4: Socket Event Handlers

#### File: `server/socketHandlers.js`
```javascript
import { documentStore } from './documentStore.js';
import { userManager } from './userManager.js';

export const setupSocketHandlers = (io) => {
  io.on('connection', (socket) => {
    console.log(`✅ Client connected: ${socket.id}`);

    // Create user on connection
    const user = userManager.createUser(socket.id);

    // Send user info to client
    socket.emit('user-info', {
      userId: user.userId,
      name: user.name,
      color: user.color
    });

    // ============================================
    // JOIN DOCUMENT
    // ============================================
    socket.on('join-document', ({ documentId, userName }) => {
      console.log(`📄 User ${socket.id} joining document: ${documentId}`);

      // Update user name if provided
      if (userName) {
        user.name = userName;
      }

      // Leave previous document room if any
      if (user.currentDocument) {
        socket.leave(user.currentDocument);
        documentStore.removeUser(user.currentDocument, socket.id);
      }

      // Join new document room
      socket.join(documentId);
      userManager.setUserDocument(socket.id, documentId);

      // Add user to document
      const doc = documentStore.addUser(documentId, socket.id, user);

      // Send current document state to the joining user
      socket.emit('document-state', {
        documentId,
        content: doc.content,
        users: documentStore.getUsers(documentId)
      });

      // Notify other users in the room
      socket.to(documentId).emit('user-joined', {
        userId: user.userId,
        name: user.name,
        color: user.color,
        socketId: socket.id
      });

      console.log(`✅ User ${user.name} joined document ${documentId}`);
    });

    // ============================================
    // TEXT CHANGE
    // ============================================
    socket.on('text-change', ({ documentId, content, cursorPosition }) => {
      // Update document content
      documentStore.updateContent(documentId, content);

      // Update cursor position
      if (cursorPosition !== undefined) {
        documentStore.updateCursor(documentId, socket.id, cursorPosition);
      }

      // Broadcast to all users in the room except sender
      socket.to(documentId).emit('text-update', {
        content,
        userId: user.userId,
        timestamp: Date.now()
      });

      console.log(`📝 Text changed in ${documentId} by ${user.name}`);
    });

    // ============================================
    // CURSOR MOVE
    // ============================================
    socket.on('cursor-move', ({ documentId, position }) => {
      documentStore.updateCursor(documentId, socket.id, position);

      // Broadcast cursor position to other users
      socket.to(documentId).emit('cursor-update', {
        userId: user.userId,
        name: user.name,
        color: user.color,
        position
      });
    });

    // ============================================
    // DISCONNECT
    // ============================================
    socket.on('disconnect', () => {
      console.log(`❌ Client disconnected: ${socket.id}`);

      const documentId = user.currentDocument;

      if (documentId) {
        // Remove user from document
        documentStore.removeUser(documentId, socket.id);

        // Notify other users
        socket.to(documentId).emit('user-left', {
          userId: user.userId,
          name: user.name
        });
      }

      // Remove user from manager
      userManager.removeUser(socket.id);
    });

    // ============================================
    // GET STATS (for debugging)
    // ============================================
    socket.on('get-stats', () => {
      socket.emit('stats', {
        documents: documentStore.getStats(),
        users: userManager.getStats()
      });
    });
  });

  // Log server stats every 30 seconds (optional)
  setInterval(() => {
    const stats = documentStore.getStats();
    console.log(`📊 Server Stats - Documents: ${stats.totalDocuments}, Users: ${userManager.getStats().totalUsers}`);
  }, 30000);
};
```

---

## Frontend Implementation

### Step 1: Socket Constants

#### File: `src/utils/socketEvents.js`
```javascript
// Socket event names as constants to avoid typos
export const SOCKET_EVENTS = {
  // Client -> Server
  JOIN_DOCUMENT: 'join-document',
  TEXT_CHANGE: 'text-change',
  CURSOR_MOVE: 'cursor-move',
  GET_STATS: 'get-stats',

  // Server -> Client
  USER_INFO: 'user-info',
  DOCUMENT_STATE: 'document-state',
  TEXT_UPDATE: 'text-update',
  CURSOR_UPDATE: 'cursor-update',
  USER_JOINED: 'user-joined',
  USER_LEFT: 'user-left',
  STATS: 'stats',

  // Connection events
  CONNECT: 'connect',
  DISCONNECT: 'disconnect',
  CONNECT_ERROR: 'connect_error'
};
```

### Step 2: Socket Connection Hook

#### File: `src/hooks/useSocket.js`
```javascript
import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { SOCKET_EVENTS } from '../utils/socketEvents';

const SOCKET_SERVER_URL = 'http://localhost:3001';

export const useSocket = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const socketRef = useRef(null);

  useEffect(() => {
    // Create socket connection
    socketRef.current = io(SOCKET_SERVER_URL, {
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    const socket = socketRef.current;

    // Connection handlers
    socket.on(SOCKET_EVENTS.CONNECT, () => {
      console.log('✅ Connected to server');
      setIsConnected(true);
    });

    socket.on(SOCKET_EVENTS.DISCONNECT, () => {
      console.log('❌ Disconnected from server');
      setIsConnected(false);
    });

    socket.on(SOCKET_EVENTS.CONNECT_ERROR, (error) => {
      console.error('Connection error:', error);
      setIsConnected(false);
    });

    // Receive user info from server
    socket.on(SOCKET_EVENTS.USER_INFO, (info) => {
      console.log('User info received:', info);
      setUserInfo(info);
    });

    // Cleanup on unmount
    return () => {
      socket.disconnect();
    };
  }, []);

  return {
    socket: socketRef.current,
    isConnected,
    userInfo
  };
};
```

### Step 3: Document State Hook

#### File: `src/hooks/useDocument.js`
```javascript
import { useState, useEffect, useCallback } from 'react';
import { SOCKET_EVENTS } from '../utils/socketEvents';

export const useDocument = (socket, documentId, userName) => {
  const [content, setContent] = useState('');
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Join document room
  useEffect(() => {
    if (!socket || !documentId) return;

    setIsLoading(true);

    // Join the document
    socket.emit(SOCKET_EVENTS.JOIN_DOCUMENT, {
      documentId,
      userName
    });

    // Listen for initial document state
    const handleDocumentState = ({ content: docContent, users: docUsers }) => {
      console.log('Document state received');
      setContent(docContent);
      setUsers(docUsers);
      setIsLoading(false);
    };

    // Listen for text updates from other users
    const handleTextUpdate = ({ content: newContent }) => {
      console.log('Text update received');
      setContent(newContent);
    };

    // Listen for user joined
    const handleUserJoined = (user) => {
      console.log('User joined:', user.name);
      setUsers(prev => [...prev, user]);
    };

    // Listen for user left
    const handleUserLeft = ({ userId }) => {
      console.log('User left:', userId);
      setUsers(prev => prev.filter(u => u.userId !== userId));
    };

    // Listen for cursor updates
    const handleCursorUpdate = ({ userId, position }) => {
      setUsers(prev => prev.map(u =>
        u.userId === userId ? { ...u, cursorPosition: position } : u
      ));
    };

    // Attach listeners
    socket.on(SOCKET_EVENTS.DOCUMENT_STATE, handleDocumentState);
    socket.on(SOCKET_EVENTS.TEXT_UPDATE, handleTextUpdate);
    socket.on(SOCKET_EVENTS.USER_JOINED, handleUserJoined);
    socket.on(SOCKET_EVENTS.USER_LEFT, handleUserLeft);
    socket.on(SOCKET_EVENTS.CURSOR_UPDATE, handleCursorUpdate);

    // Cleanup
    return () => {
      socket.off(SOCKET_EVENTS.DOCUMENT_STATE, handleDocumentState);
      socket.off(SOCKET_EVENTS.TEXT_UPDATE, handleTextUpdate);
      socket.off(SOCKET_EVENTS.USER_JOINED, handleUserJoined);
      socket.off(SOCKET_EVENTS.USER_LEFT, handleUserLeft);
      socket.off(SOCKET_EVENTS.CURSOR_UPDATE, handleCursorUpdate);
    };
  }, [socket, documentId, userName]);

  // Send text changes to server
  const updateContent = useCallback((newContent, cursorPosition) => {
    if (!socket) return;

    setContent(newContent); // Optimistic update
    socket.emit(SOCKET_EVENTS.TEXT_CHANGE, {
      documentId,
      content: newContent,
      cursorPosition
    });
  }, [socket, documentId]);

  // Send cursor position to server
  const updateCursor = useCallback((position) => {
    if (!socket) return;

    socket.emit(SOCKET_EVENTS.CURSOR_MOVE, {
      documentId,
      position
    });
  }, [socket, documentId]);

  return {
    content,
    users,
    isLoading,
    updateContent,
    updateCursor
  };
};
```

### Step 4: Editor Component

#### File: `src/components/Editor.jsx`
```javascript
import { useRef, useEffect } from 'react';
import './Editor.css';

export const Editor = ({ content, onChange, onCursorMove, disabled }) => {
  const textareaRef = useRef(null);

  const handleChange = (e) => {
    const newContent = e.target.value;
    const cursorPosition = e.target.selectionStart;
    onChange(newContent, cursorPosition);
  };

  const handleSelect = () => {
    if (textareaRef.current) {
      const cursorPosition = textareaRef.current.selectionStart;
      onCursorMove(cursorPosition);
    }
  };

  // Focus on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  return (
    <div className="editor-container">
      <textarea
        ref={textareaRef}
        className="editor-textarea"
        value={content}
        onChange={handleChange}
        onSelect={handleSelect}
        onKeyUp={handleSelect}
        onClick={handleSelect}
        disabled={disabled}
        placeholder="Start typing... Your changes will be synced in real-time!"
        spellCheck="false"
      />
    </div>
  );
};
```

#### File: `src/components/Editor.css`
```css
.editor-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.editor-textarea {
  flex: 1;
  width: 100%;
  padding: 20px;
  font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
  font-size: 14px;
  line-height: 1.6;
  border: none;
  outline: none;
  resize: none;
  background: #1e1e1e;
  color: #d4d4d4;
}

.editor-textarea::placeholder {
  color: #666;
}

.editor-textarea:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
```

### Step 5: User List Component

#### File: `src/components/UserList.jsx`
```javascript
import './UserList.css';

export const UserList = ({ users, currentUserId }) => {
  return (
    <div className="user-list">
      <h3 className="user-list-title">Active Users ({users.length})</h3>
      <div className="user-list-items">
        {users.map(user => (
          <div key={user.userId} className="user-item">
            <div
              className="user-color-indicator"
              style={{ backgroundColor: user.color }}
            />
            <span className="user-name">
              {user.name}
              {user.userId === currentUserId && ' (You)'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
```

#### File: `src/components/UserList.css`
```css
.user-list {
  width: 250px;
  background: #252526;
  border-left: 1px solid #3e3e42;
  padding: 20px;
  overflow-y: auto;
}

.user-list-title {
  color: #cccccc;
  font-size: 14px;
  font-weight: 600;
  margin: 0 0 15px 0;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.user-list-items {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.user-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  background: #2d2d30;
  border-radius: 4px;
}

.user-color-indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
}

.user-name {
  color: #cccccc;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
```

### Step 6: Connection Status Component

#### File: `src/components/ConnectionStatus.jsx`
```javascript
import './ConnectionStatus.css';

export const ConnectionStatus = ({ isConnected }) => {
  return (
    <div className={`connection-status ${isConnected ? 'connected' : 'disconnected'}`}>
      <div className="status-indicator" />
      <span className="status-text">
        {isConnected ? 'Connected' : 'Disconnected'}
      </span>
    </div>
  );
};
```

#### File: `src/components/ConnectionStatus.css`
```css
.connection-status {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: #2d2d30;
  border-bottom: 1px solid #3e3e42;
  font-size: 12px;
}

.status-indicator {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  animation: pulse 2s infinite;
}

.connection-status.connected .status-indicator {
  background: #4CAF50;
}

.connection-status.disconnected .status-indicator {
  background: #f44336;
  animation: none;
}

.status-text {
  color: #cccccc;
  font-weight: 500;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}
```

### Step 7: Main App Component

#### File: `src/App.jsx`
```javascript
import { useState } from 'react';
import { useSocket } from './hooks/useSocket';
import { useDocument } from './hooks/useDocument';
import { Editor } from './components/Editor';
import { UserList } from './components/UserList';
import { ConnectionStatus } from './components/ConnectionStatus';
import './App.css';

function App() {
  const [userName, setUserName] = useState('');
  const [hasJoined, setHasJoined] = useState(false);
  const [documentId] = useState('doc-1'); // For now, use a single document

  const { socket, isConnected, userInfo } = useSocket();
  const { content, users, isLoading, updateContent, updateCursor } = useDocument(
    socket,
    hasJoined ? documentId : null,
    userName
  );

  const handleJoin = (e) => {
    e.preventDefault();
    if (userName.trim()) {
      setHasJoined(true);
    }
  };

  // Show join screen if not joined
  if (!hasJoined) {
    return (
      <div className="join-screen">
        <div className="join-card">
          <h1>Collaborative Document Editor</h1>
          <p>Enter your name to start editing</p>
          <form onSubmit={handleJoin}>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Your name"
              className="name-input"
              autoFocus
            />
            <button type="submit" className="join-button">
              Join Document
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <ConnectionStatus isConnected={isConnected} />
      <div className="app-content">
        <div className="editor-section">
          {isLoading ? (
            <div className="loading">Loading document...</div>
          ) : (
            <Editor
              content={content}
              onChange={updateContent}
              onCursorMove={updateCursor}
              disabled={!isConnected}
            />
          )}
        </div>
        <UserList users={users} currentUserId={userInfo?.userId} />
      </div>
    </div>
  );
}

export default App;
```

#### File: `src/App.css`
```css
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen',
    'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue',
    sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.app {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #1e1e1e;
}

.app-content {
  flex: 1;
  display: flex;
  overflow: hidden;
}

.editor-section {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #cccccc;
  font-size: 16px;
}

/* Join Screen */
.join-screen {
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
}

.join-card {
  background: white;
  padding: 40px;
  border-radius: 12px;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 400px;
  width: 90%;
}

.join-card h1 {
  font-size: 24px;
  margin-bottom: 10px;
  color: #333;
}

.join-card p {
  color: #666;
  margin-bottom: 30px;
}

.join-card form {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.name-input {
  padding: 12px 16px;
  font-size: 16px;
  border: 2px solid #e0e0e0;
  border-radius: 6px;
  outline: none;
  transition: border-color 0.3s;
}

.name-input:focus {
  border-color: #667eea;
}

.join-button {
  padding: 12px 16px;
  font-size: 16px;
  font-weight: 600;
  color: white;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 6px;
  cursor: pointer;
  transition: transform 0.2s;
}

.join-button:hover {
  transform: translateY(-2px);
}

.join-button:active {
  transform: translateY(0);
}
```

---

## Socket Event Flow

### Complete Event Lifecycle

```
1. USER CONNECTS
   ├─ Client: Socket connects to server
   ├─ Server: Emits 'user-info' with userId, name, color
   └─ Client: Stores user info in state

2. USER JOINS DOCUMENT
   ├─ Client: Emits 'join-document' { documentId, userName }
   ├─ Server: Adds user to document room
   ├─ Server: Emits 'document-state' to joining user
   ├─ Client: Updates local document content and users list
   └─ Server: Broadcasts 'user-joined' to other users in room

3. USER TYPES IN EDITOR
   ├─ Client: Updates local state (optimistic update)
   ├─ Client: Emits 'text-change' { documentId, content, cursorPosition }
   ├─ Server: Updates document in storage
   └─ Server: Broadcasts 'text-update' to other users

4. OTHER USER RECEIVES UPDATE
   ├─ Client: Receives 'text-update' event
   └─ Client: Updates editor content

5. USER MOVES CURSOR
   ├─ Client: Detects cursor position change
   ├─ Client: Emits 'cursor-move' { documentId, position }
   └─ Server: Broadcasts 'cursor-update' to other users

6. USER DISCONNECTS
   ├─ Server: Detects disconnect event
   ├─ Server: Removes user from document
   ├─ Server: Broadcasts 'user-left' to other users
   └─ Client: Updates users list
```

---

## Step-by-Step Implementation

### Phase 1: Backend Setup

**Step 1:** Create server directory and initialize
```bash
mkdir server
cd server
npm init -y
```

**Step 2:** Install dependencies
```bash
npm install express socket.io cors
npm install -D nodemon
```

**Step 3:** Create files in order:
1. `server/package.json` - Update with scripts
2. `server/documentStore.js` - Document storage logic
3. `server/userManager.js` - User management logic
4. `server/socketHandlers.js` - Socket event handlers
5. `server/index.js` - Main server file

**Step 4:** Test server
```bash
npm run dev
```
Expected output: "Server running on http://localhost:3001"

### Phase 2: Frontend Socket Integration

**Step 5:** Install socket.io-client (in root directory)
```bash
cd ..
npm install socket.io-client
```

**Step 6:** Create utility files:
1. `src/utils/socketEvents.js` - Event constants

**Step 7:** Create hooks:
1. `src/hooks/useSocket.js` - Socket connection
2. `src/hooks/useDocument.js` - Document state

**Step 8:** Create components:
1. `src/components/ConnectionStatus.jsx` + CSS
2. `src/components/UserList.jsx` + CSS
3. `src/components/Editor.jsx` + CSS

**Step 9:** Update App:
1. `src/App.jsx` - Main app logic
2. `src/App.css` - App styles

**Step 10:** Test the application
```bash
npm run dev
```

---

## Running the Application

### Prerequisites
- Node.js v18 or higher
- npm v9 or higher
- Modern web browser

### Terminal 1 - Start Backend Server
```bash
cd server
npm install        # First time only
npm run dev
```

**Expected output:**
```
🚀 Server running on http://localhost:3001
🔌 Socket.IO server ready for connections
```

### Terminal 2 - Start Frontend
```bash
# From root directory
npm install        # First time only
npm run dev
```

**Expected output:**
```
  VITE v7.1.7  ready in 500 ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### Testing
1. Open `http://localhost:5173` in your browser
2. Enter your name and click "Join Document"
3. Open another browser window/tab at the same URL
4. Enter a different name
5. Type in one window - see changes in the other!

---

## Troubleshooting

### Problem: "Cannot connect to server"
**Solution:**
- Ensure backend server is running on port 3001
- Check if port 3001 is available: `lsof -i :3001`
- Verify CORS settings in `server/index.js`

### Problem: "Changes not syncing"
**Solution:**
- Check browser console for socket errors
- Verify socket connection status (should show "Connected")
- Ensure both users are in the same document
- Check server logs for event emissions

### Problem: "Port already in use"
**Solution:**
```bash
# Kill process on port 3001
lsof -i :3001
kill -9 <PID>

# Or change port in server/index.js and src/hooks/useSocket.js
```

### Problem: "Users not showing up"
**Solution:**
- Check if 'join-document' event is being emitted
- Verify server is broadcasting 'user-joined' event
- Check UserList component is receiving users array

### Problem: "Text duplicating or acting weird"
**Solution:**
- Ensure only one socket connection per component
- Check if you're not joining the same document twice
- Verify optimistic updates are not conflicting

---

## Future Enhancements

### Short-term Improvements
1. **Multiple Documents** - Document selector/router
2. **Persistent Storage** - Save to database (MongoDB/PostgreSQL)
3. **User Authentication** - Login system with JWT
4. **Rich Text Editor** - Use Quill.js or Draft.js
5. **Cursor Indicators** - Visual indicators showing other users' cursors
6. **Typing Indicators** - Show when users are typing

### Medium-term Features
1. **Document History** - Undo/redo with operational transformation
2. **Comments System** - Inline comments and discussions
3. **File Upload** - Attach images and files
4. **Export Options** - PDF, Markdown, HTML export
5. **Search & Replace** - Find text in document
6. **Permissions** - Read-only vs edit access

### Advanced Features
1. **Operational Transformation** - Proper conflict resolution
2. **CRDT Implementation** - Conflict-free replicated data types
3. **Video/Audio Chat** - WebRTC integration
4. **Code Execution** - Run code snippets (for coding docs)
5. **AI Assistance** - Claude API integration for suggestions
6. **Mobile App** - React Native version

### Performance Optimizations
1. **Debouncing** - Reduce socket emissions
2. **Delta Updates** - Send only changes, not full content
3. **Compression** - Compress large documents
4. **Caching** - Redis for document caching
5. **Load Balancing** - Multiple server instances
6. **Database Indexing** - Optimize queries

---

## Learning Resources

### Socket.IO
- Official Docs: https://socket.io/docs/v4/
- Tutorial: https://socket.io/get-started/chat

### React Hooks
- Official Docs: https://react.dev/reference/react

### Operational Transformation
- Understanding OT: https://operational-transformation.github.io/
- ShareDB: https://github.com/share/sharedb

### CRDT
- Introduction: https://crdt.tech/
- Yjs: https://docs.yjs.dev/

---

## Project Checklist

### Backend
- [ ] Express server setup
- [ ] Socket.IO configuration
- [ ] Document storage implementation
- [ ] User management
- [ ] Socket event handlers
- [ ] Error handling
- [ ] Server logging

### Frontend
- [ ] Socket.IO client installation
- [ ] Socket connection hook
- [ ] Document state hook
- [ ] Editor component
- [ ] User list component
- [ ] Connection status indicator
- [ ] Join screen
- [ ] Styling

### Testing
- [ ] Single user editing
- [ ] Multi-user editing
- [ ] Connection/disconnection
- [ ] Cursor synchronization
- [ ] User presence
- [ ] Error scenarios

### Documentation
- [ ] Implementation guide
- [ ] Code comments
- [ ] README.md
- [ ] API documentation

---

## Conclusion

This implementation guide provides a complete blueprint for building a real-time collaborative document editor. Follow the steps sequentially, test each component as you build, and refer back to this document when you need clarification.

**Key Takeaways:**
- Socket.IO simplifies WebSocket communication
- React hooks make state management clean
- Real-time features require careful event handling
- Start simple, then add complexity

**Next Steps:**
1. Follow the implementation steps in order
2. Test thoroughly at each phase
3. Add your own features and improvements
4. Deploy to production (Heroku, Railway, or similar)

Happy coding!
