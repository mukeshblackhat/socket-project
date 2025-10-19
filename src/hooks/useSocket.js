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
