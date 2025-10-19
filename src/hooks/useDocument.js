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
