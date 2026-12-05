import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { io } from "socket.io-client";
import api from "../services/api";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isConnected, setIsConnected] = useState(false);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get("/notifications");

      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch (error) {
      console.error(
        "Failed to fetch notifications:",
        error.response?.data?.message || error.message,
      );
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("token");

    // Don't connect if user is not logged in
    if (!token) {
      setSocket(null);
      setNotifications([]);
      setUnreadCount(0);
      setIsConnected(false);
      return;
    }

    // Connect to backend Socket.IO server
    const socketInstance = io("http://localhost:5000", {
      auth: {
        token,
      },
    });

    setSocket(socketInstance);

    socketInstance.on("connect", () => {
      console.log("Socket connected:", socketInstance.id);
      setIsConnected(true);

      fetchNotifications();
    });

    socketInstance.on("disconnect", () => {
      console.log("Socket disconnected");
      setIsConnected(false);
    });

    socketInstance.on("connect_error", (error) => {
      console.error("Socket connection error:", error.message);
      setIsConnected(false);
    });

    // Listen for new notifications
    socketInstance.on("notification:new", (notification) => {
      console.log("New notification received:", notification);

      // Admin events currently don't include a notification _id.
      // Fetch saved notifications to get their complete records.
      if (!notification._id) {
        fetchNotifications();
        return;
      }

      setNotifications((previous) => {
        const alreadyExists = previous.some(
          (item) => item._id === notification._id,
        );

        if (alreadyExists) return previous;

        return [notification, ...previous];
      });

      if (!notification.isRead) {
        setUnreadCount((previous) => previous + 1);
      }
    });

    return () => {
      socketInstance.disconnect();
      setSocket(null);
      setIsConnected(false);
    };
  }, [fetchNotifications]);

  // Mark one notification as read
  const markAsRead = async (notificationId) => {
    try {
      await api.put(`/notifications/${notificationId}/read`);

      setNotifications((previous) =>
        previous.map((notification) =>
          notification._id === notificationId
            ? { ...notification, isRead: true }
            : notification,
        ),
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await api.put("/notifications/read-all");

      setNotifications((previous) =>
        previous.map((notification) => ({
          ...notification,
          isRead: true,
        })),
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
    }
  };

  return (
    <SocketContext.Provider
      value={{
        socket,
        notifications,
        unreadCount,
        isConnected,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

// Custom hook
export const useSocket = () => {
  const context = useContext(SocketContext);

  if (!context) {
    throw new Error("useSocket must be used inside SocketProvider");
  }

  return context;
};
