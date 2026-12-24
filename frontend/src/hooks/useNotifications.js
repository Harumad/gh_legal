import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { api } from '../service/api';
import { useSettings } from './useSettings';

export function useNotifications(navigate) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { settings } = useSettings();
  const notificationSettings = useMemo(() => settings?.notifications || {}, [settings?.notifications]);
  
  // Refs for real-time listener and cleanup
  const isMountedRef = useRef(true);
  const seenNotificationIdsRef = useRef(new Set());
  const notificationSettingsRef = useRef(notificationSettings);
  
  // Keep settings ref updated
  useEffect(() => {
    notificationSettingsRef.current = notificationSettings;
  }, [notificationSettings]);

  // Send browser notification
  const sendBrowserNotification = useCallback((title, message, data = {}) => {
    const currentSettings = notificationSettingsRef.current;
    if (!currentSettings?.browserNotifications) return;
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    try {
      const notification = new Notification(title, {
        body: message,
        icon: '/favicon.svg',
        badge: '/favicon.svg',
        tag: data.notificationId || 'AILegal-notification',
        data: data,
        requireInteraction: true,
      });

      notification.onclick = () => {
        window.focus();
        let targetPath = null;
        if (data.conversationId) {
          targetPath = `/inbox?conversation=${data.conversationId}`;
        } else if (data.orderId) {
          targetPath = `/orders/${data.orderId}`;
        } else if (data.productId) {
          targetPath = `/products/${data.productId}`;
        } else if (data.customerId) {
          targetPath = `/customers/${data.customerId}`;
        }
        if (targetPath) {
          window.location.href = targetPath;
        }
        notification.close();
      };
    } catch (err) {
      console.error('Failed to show browser notification:', err);
    }
  }, []);

  const fetchEvents = useCallback(async (unreadOnly = false) => {
    if (!isMountedRef.current) return;
    try {
      setLoading(true);
      const params = unreadOnly ? { unread_only: 'true' } : {};
      const data = await api.notifications.list(params);
      if (isMountedRef.current) {
        setEvents(data);
        // Track seen notification IDs to prevent duplicates from listener
        data.forEach(e => seenNotificationIdsRef.current.add(e.id));
        setError(null);
      }
    } catch (err) {
      if (isMountedRef.current) {
        setError(err.message);
        console.error('Failed to fetch notifications:', err);
      }
    } finally {
      if (isMountedRef.current) {
        setLoading(false);
      }
    }
  }, []);
  
  // Initial fetch
  useEffect(() => {
    (async () => {
      await fetchEvents();
    })();
  }, [fetchEvents]);

  // Poll for new notifications (local mode â€” no real-time listener).
  useEffect(() => {
    const interval = setInterval(() => {
      fetchEvents();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchEvents]);

  // Request notification permission
  const requestNotificationPermission = useCallback(async () => {
    if (!('Notification' in window)) {
      return { success: false, reason: 'not_supported' };
    }
    if (Notification.permission === 'granted') {
      return { success: true };
    }
    if (Notification.permission === 'denied') {
      return { success: false, reason: 'denied' };
    }
    try {
      const permission = await Notification.requestPermission();
      return { success: permission === 'granted', reason: permission };
    } catch (err) {
      console.error('Failed to request notification permission:', err);
      return { success: false, reason: 'error' };
    }
  }, []);

  const createEvent = useCallback(async (eventData) => {
    try {
      const newEvent = await api.notifications.create(eventData);
      setEvents((current) => {
        if (current.some(e => e.id === newEvent.id)) return current;
        return [newEvent, ...current].slice(0, 50);
      });
      return newEvent;
    } catch (err) {
      console.error('Failed to create notification:', err);
      throw err;
    }
  }, []);

  const markRead = useCallback(async (eventId) => {
    try {
      await api.notifications.markRead(eventId);
      setEvents((current) =>
        current.map((e) =>
          e.id === eventId ? { ...e, read: true } : e
        )
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
      throw err;
    }
  }, []);

  const deleteEvent = useCallback(async (eventId) => {
    try {
      await api.notifications.delete(eventId);
      setEvents((current) => current.filter((e) => e.id !== eventId));
      seenNotificationIdsRef.current.delete(eventId);
    } catch (err) {
      console.error('Failed to delete notification:', err);
      throw err;
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await api.notifications.markAllRead();
      setEvents((current) =>
        current.map((e) => ({ ...e, read: true }))
      );
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
      throw err;
    }
  }, []);

  const clearAll = useCallback(async () => {
    try {
      await api.notifications.clearAll();
      seenNotificationIdsRef.current.clear();
      setEvents([]);
    } catch (err) {
      console.error('Failed to clear notifications:', err);
      throw err;
    }
  }, []);

  const handleNotificationClick = useCallback((notification) => {
    // Mark as read
    if (!notification.read) {
      markRead(notification.id);
    }
    // Navigate based on notification type and metadata
    const meta = notification.metadata || {};
    let targetPath = null;
    
    if (meta.conversation_id) {
      targetPath = `/inbox?conversation=${meta.conversation_id}`;
    } else if (meta.order_id) {
      targetPath = `/orders/${meta.order_id}`;
    } else if (meta.product_id) {
      targetPath = `/products/${meta.product_id}`;
    } else if (meta.customer_id) {
      targetPath = `/customers/${meta.customer_id}`;
    } else if (meta.billing) {
      targetPath = '/billing';
    }
    
    if (targetPath) {
      if (navigate) {
        navigate(targetPath);
      } else {
        window.location.href = targetPath;
      }
    }
  }, [markRead, navigate]);

  const unreadCount = events.filter((e) => !e.read).length;

  return {
    events,
    loading,
    error,
    unreadCount,
    refetch: fetchEvents,
    createEvent,
    markRead,
    markAllRead,
    clearAll,
    deleteEvent,
    sendBrowserNotification,
    requestNotificationPermission,
    handleNotificationClick,
    notificationSettings,
  };
}
