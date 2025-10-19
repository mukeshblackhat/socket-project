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
