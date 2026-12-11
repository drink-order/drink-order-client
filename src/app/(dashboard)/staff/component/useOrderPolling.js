import { useCallback, useEffect, useRef } from "react";

export function useOrderPolling(fetchOrders, sortOption) {
  const fetchRef = useRef(fetchOrders);
  const requestRef = useRef(null);

  useEffect(() => {
    fetchRef.current = fetchOrders;
  }, [fetchOrders]);

  const cancelRefresh = useCallback(() => {
    requestRef.current?.controller.abort();
    requestRef.current = null;
  }, []);

  const runRefresh = useCallback(async (background) => {
    if (background && (document.hidden || requestRef.current)) return;

    cancelRefresh();
    const request = { controller: new AbortController(), background };
    requestRef.current = request;
    try {
      await fetchRef.current(request.controller.signal, background);
    } finally {
      if (requestRef.current === request) requestRef.current = null;
    }
  }, [cancelRefresh]);

  const refreshOrders = useCallback(() => runRefresh(false), [runRefresh]);

  useEffect(() => {
    refreshOrders();
  }, [refreshOrders, sortOption]);

  useEffect(() => {
    let timer;

    const updatePolling = () => {
      window.clearInterval(timer);
      if (document.hidden) {
        if (requestRef.current?.background) cancelRefresh();
        return;
      }

      timer = window.setInterval(() => runRefresh(true), 15000);
    };

    const onVisibilityChange = () => {
      updatePolling();
      if (!document.hidden) runRefresh(true);
    };

    updatePolling();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      cancelRefresh();
    };
  }, [cancelRefresh, runRefresh]);

  return { refreshOrders, cancelRefresh };
}
