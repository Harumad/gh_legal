import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../service/api';

export function useOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOrders = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      const data = await api.orders.list();
      setOrders(data);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Failed to fetch orders:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await fetchOrders();
    })();
  }, [fetchOrders]);

  useEffect(() => {
    const onFocus = () => fetchOrders(true);
    window.addEventListener('focus', onFocus);
    const timer = setInterval(() => fetchOrders(true), 30000);
    return () => {
      window.removeEventListener('focus', onFocus);
      clearInterval(timer);
    };
  }, [fetchOrders]);

  const fetchRef = useRef(fetchOrders);
  useEffect(() => {
    fetchRef.current = fetchOrders;
  }, [fetchOrders]);

  useEffect(() => {
    let cancelled = false;
    let controller = null;
    let retryTimer = null;
    let debounceTimer = null;

    const refetchSoon = () => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        if (!cancelled) fetchRef.current(true);
      }, 250);
    };

    const connect = async () => {
      try {
        controller = new AbortController();
        const response = await api.events.stream({ signal: controller.signal });
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        while (!cancelled) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split('\n\n');
          buffer = parts.pop() || '';
          for (const part of parts) {
            const line = part.split('\n').find((item) => item.startsWith('data:'));
            if (!line) continue;
            try {
              const event = JSON.parse(line.slice(5).trim());
              if (event?.type === 'order_created' || event?.type === 'order_updated') {
                refetchSoon();
              }
            } catch {
              continue;
            }
          }
        }
      } catch {
        if (!cancelled) retryTimer = setTimeout(connect, 3000);
        return;
      }
      if (!cancelled) retryTimer = setTimeout(connect, 3000);
    };

    connect();
    return () => {
      cancelled = true;
      controller?.abort();
      if (retryTimer) clearTimeout(retryTimer);
      if (debounceTimer) clearTimeout(debounceTimer);
    };
  }, []);

  const createOrder = useCallback(async (orderData) => {
    try {
      const newOrder = await api.orders.create(orderData);
      setOrders((current) => [newOrder, ...current]);
      return newOrder;
    } catch (err) {
      console.error('Failed to create order:', err);
      throw err;
    }
  }, []);

  const updateOrder = useCallback(async (orderId, updateData) => {
    try {
      const updated = await api.orders.update(orderId, updateData);
      setOrders((current) => current.map((o) => (o.id === orderId ? updated : o)));
      return updated;
    } catch (err) {
      console.error('Failed to update order:', err);
      throw err;
    }
  }, []);

  const deleteOrder = useCallback(async (orderId) => {
    try {
      await api.orders.delete(orderId);
      setOrders((current) => current.filter((o) => o.id !== orderId));
    } catch (err) {
      console.error('Failed to delete order:', err);
      throw err;
    }
  }, []);

  return {
    orders,
    loading,
    error,
    refetch: fetchOrders,
    createOrder,
    updateOrder,
    deleteOrder,
  };
}
