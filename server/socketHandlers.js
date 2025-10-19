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
