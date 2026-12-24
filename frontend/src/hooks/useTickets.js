import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../service/api';
import { useEventStream } from './useEventStream';

// Live support tickets: the backend stores them (users/{uid}/tickets) and
// pushes a ticket_updated SSE event on every create/update, so every open
// tab stays in sync. The 60s poll remains the safety net for missed frames.
export function useTickets() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTickets = useCallback(async (isPolling = false) => {
    if (!isPolling) {
      setLoading(true);
    }
    try {
      const data = await api.tickets.list();
      setItems(Array.isArray(data) ? data : []);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Failed to fetch tickets:', err);
    } finally {
      if (!isPolling) {
        setLoading(false);
      }
    }
  }, []);

  // Initial load (async .then avoids the sync-setState-in-effect lint rule)
  useEffect(() => {
    let cancelled = false;
    api.tickets.list()
      .then((data) => {
        if (!cancelled) {
          setItems(Array.isArray(data) ? data : []);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
          console.error('Failed to fetch tickets:', err);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  // Safety net when an SSE frame never arrives
  useEffect(() => {
    const intervalId = setInterval(() => fetchTickets(true), 60000);
    return () => clearInterval(intervalId);
  }, [fetchTickets]);

  const fetchRef = useRef(fetchTickets);
  useEffect(() => {
    fetchRef.current = fetchTickets;
  }, [fetchTickets]);

  const debounceRef = useRef(null);
  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, []);

  useEventStream(useCallback((event) => {
    if (event?.type !== 'ticket_updated') return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchRef.current(true), 250);
  }, []));

  const add = useCallback(async (payload) => {
    const created = await api.tickets.create(payload);
    setItems((current) => [created, ...current.filter((t) => t.id !== created.id)]);
    return created;
  }, []);

  const update = useCallback(async (id, patch) => {
    let previous = null;
    setItems((current) => current.map((t) => {
      if (t.id !== id) return t;
      previous = t;
      return { ...t, ...patch };
    }));
    try {
      const updated = await api.tickets.update(id, patch);
      setItems((current) => current.map((t) => (t.id === id ? updated : t)));
      return updated;
    } catch (err) {
      if (previous) {
        setItems((current) => current.map((t) => (t.id === id ? previous : t)));
      }
      throw err;
    }
  }, []);

  return {
    items,
    loading,
    error,
    add,
    update,
    refetch: () => fetchTickets(false),
  };
}

export default useTickets;
