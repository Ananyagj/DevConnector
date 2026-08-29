import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { BASE_URL } from '../utils/constants';
import axios from 'axios';

const SocketContext = createContext();

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState(null);

  useEffect(() => {
    // Get JWT token from an API call or from memory
    const initializeSocket = async () => {
      try {
        // The JWT is sent via HTTP-only cookie automatically with Socket.IO connection
        // since withCredentials is true. The backend will validate it.
        
        const socketURL = BASE_URL || "http://localhost:3001";
        
        console.log(`🔌 Connecting to WebSocket at: ${socketURL}`);

        const newSocket = io(socketURL, {
          withCredentials: true, // This sends cookies automatically
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: 5,
          transports: ['websocket', 'polling'],
          upgrade: true,
          rememberUpgrade: true,
        });

        newSocket.on('connect', () => {
          console.log('✅ Connected to Socket.IO server');
          setIsConnected(true);
          setConnectionError(null);
        });

        newSocket.on('disconnect', (reason) => {
          console.log('⚠️ Disconnected from server:', reason);
          setIsConnected(false);
        });

        newSocket.on('connect_error', (error) => {
          console.error('❌ Socket connection error:', error);
          setConnectionError(error.message);
        });

        newSocket.on('error', (error) => {
          console.error('❌ Socket error:', error);
          setConnectionError(error);
        });

        setSocket(newSocket);

        return () => {
          newSocket.close();
        };
      } catch (error) {
        console.error('❌ Failed to initialize socket:', error);
        setConnectionError(error.message);
      }
    };

    initializeSocket();
  }, []);

  const joinRoom = (userId) => {
    if (socket && isConnected) {
      socket.emit('join', userId);
      console.log(`Joined room: ${userId}`);
    } else {
      console.warn('Socket not connected');
    }
  };

  const sendConnectionRequest = (fromUserId, toUserId) => {
    if (socket && isConnected) {
      socket.emit('send-connection-request', { fromUserId, toUserId });
    } else {
      console.warn('Socket not connected - cannot send connection request');
    }
  };

  const acceptConnection = (fromUserId, toUserId) => {
    if (socket && isConnected) {
      socket.emit('accept-connection', { fromUserId, toUserId });
    } else {
      console.warn('Socket not connected - cannot accept connection');
    }
  };

  const value = {
    socket,
    isConnected,
    connectionError,
    joinRoom,
    sendConnectionRequest,
    acceptConnection,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};