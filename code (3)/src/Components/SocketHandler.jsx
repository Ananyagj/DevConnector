import { useEffect } from 'react';
import { useSocket } from '../contexts/SocketContext';
import { useSelector, useDispatch } from 'react-redux';
import { addMessage } from '../utils/messageSlice';

const SocketHandler = () => {
  const { socket } = useSocket();
  const user = useSelector((state) => state.user);
  const dispatch = useDispatch();

  useEffect(() => {
    if (!socket || !user) {
      console.log("⚠️ SocketHandler: Socket or user not ready", { socket: !!socket, user: !!user });
      return;
    }

    console.log("🔌 SocketHandler initializing for user:", user._id);

    // Join user's room
    socket.emit('join', user._id);

    // Listen for connection requests
    socket.on('connection-request-received', (data) => {
      console.log("📬 Connection request received:", data);
      // Toast notification will be handled by Redux UI slice in future
    });

    // Listen for accepted connections
    socket.on('connection-accepted', (data) => {
      console.log("✅ Connection accepted:", data);
    });

    // Listen for incoming messages
    socket.on('receive-message', (data) => {
      console.log("📥 Message received in SocketHandler:", data);
      
      if (data.fromUserId && data.toUserId && data.text) {
        dispatch(
          addMessage({
            fromUserId: data.fromUserId.toString(),
            toUserId: data.toUserId.toString(),
            message: data.text,
            timestamp: data.createdAt,
          })
        );
      }
    });

    // Listen for message sent confirmation
    socket.on('message-sent', (data) => {
      console.log("✅ Message sent confirmation:", data);
    });

    // Error handling
    socket.on('error', (error) => {
      console.error("❌ Socket error in SocketHandler:", error);
    });

    // Cleanup listeners on component unmount
    return () => {
      socket.off('connection-request-received');
      socket.off('connection-accepted');
      socket.off('receive-message');
      socket.off('message-sent');
      socket.off('error');
    };
  }, [socket, user, dispatch]);

  return null; // This component doesn't render anything
};

export default SocketHandler;
