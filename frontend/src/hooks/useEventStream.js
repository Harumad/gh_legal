import { useEffect, useRef } from 'react';
import { api } from '../service/api';

// Subscribes to the backend SSE stream for the lifetime of the component and
// calls onEvent(event) for every frame. Reconnects after 3s when the stream
// drops, mirroring the useConversations stream; consumers filter by
// event.type and debounce their own refetches.
export function useEventStream(onEvent) {
  const handlerRef = useRef(onEvent);
  useEffect(() => {
    handlerRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    let cancelled = false;
    let controller = null;
    let retryTimer = null;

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
            const line = part.split('\n').find((l) => l.startsWith('data:'));
            if (!line) continue;
            try {
              handlerRef.current?.(JSON.parse(line.slice(5).trim()));
            } catch {
              /* ignore malformed frames */
            }
          }
        }
      } catch {
        /* network/abort - retried below */
      }
      if (!cancelled) retryTimer = setTimeout(connect, 3000);
    };

    connect();
    return () => {
      cancelled = true;
      controller?.abort();
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, []);
}

export default useEventStream;
