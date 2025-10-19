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
