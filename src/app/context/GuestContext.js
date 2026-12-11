"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useAuth } from "./AuthContext";
import { clearGuestStorage, expireGuestSession, guestSessionExpiredEvent, handleGuestSessionResponse } from "../../utils/guestSession";

const GuestContext = createContext(undefined);

export function GuestProvider({ children }) {
  const [guestSession, setGuestSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const { logout } = useAuth();

  const clearGuestSession = useCallback(() => {
    clearGuestStorage();
    setGuestSession(null);
  }, []);

  // Check if guest session is valid
  const checkGuestSession = useCallback(async () => {
    if (typeof window === 'undefined') return null;

    try {
      const token = localStorage.getItem("guest_token");
      const sessionId = localStorage.getItem("guest_session_id");
      const tableNumber = localStorage.getItem("guest_table_number");
      const expiresAt = localStorage.getItem("guest_expires_at");

      if (!token || !sessionId || !tableNumber || !expiresAt) {
        setGuestSession(null);
        return null;
      }

      // Check if session has expired
      const expireDate = new Date(expiresAt);
      const now = new Date();
      
      if (Number.isNaN(expireDate.getTime()) || expireDate <= now) {
        if (!expireGuestSession(token)) clearGuestSession();
        return null;
      }

      const sessionData = { token, sessionId, tableNumber, expiresAt };
      setGuestSession(sessionData);

      // Verify that this token still belongs to the saved table session.
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/guest/verify-session`,
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
              "Accept": "application/json",
            },
            credentials: "include",
          }
        );

        if (localStorage.getItem("guest_token") !== token) return null;

        if (response.ok) {
          const verified = await response.json();
          if (localStorage.getItem("guest_token") !== token) return null;
          if (verified.session_id !== sessionId ||
              String(verified.table_number) !== String(tableNumber)) {
            clearGuestSession();
            return null;
          }
          const verifiedSession = { ...sessionData, expiresAt: verified.expires_at };
          if (Date.parse(verifiedSession.expiresAt) <= Date.now()) {
            if (!expireGuestSession(token)) clearGuestSession();
            return null;
          }
          localStorage.setItem("guest_expires_at", verifiedSession.expiresAt);
          setGuestSession(verifiedSession);
          return verifiedSession;
        }

        if (response.status === 401 || response.status === 403) {
          if (await handleGuestSessionResponse(response, token)) return null;
          if (localStorage.getItem("guest_token") === token) clearGuestSession();
          return null;
        }

        // Temporary server errors should not discard a locally valid session.
        setGuestSession(sessionData);
        return sessionData;
      } catch (error) {
        console.warn("Could not verify guest session with backend:", error);
        if (localStorage.getItem("guest_token") !== token) return null;
        setGuestSession(sessionData);
        return sessionData;
      }
    } catch (error) {
      console.error("Guest session check failed:", error);
      clearGuestSession();
      return null;
    }
  }, [clearGuestSession]);

  useEffect(() => {
    const handleExpiry = () => setGuestSession(null);
    window.addEventListener(guestSessionExpiredEvent, handleExpiry);
    return () => window.removeEventListener(guestSessionExpiredEvent, handleExpiry);
  }, []);

  useEffect(() => {
    if (!guestSession) return;
    const checkExpiry = () => {
      if (Date.parse(guestSession.expiresAt) <= Date.now()) expireGuestSession(guestSession.token);
    };
    const delay = Math.max(0, Date.parse(guestSession.expiresAt) - Date.now());
    const timeout = setTimeout(checkExpiry, delay);
    document.addEventListener("visibilitychange", checkExpiry);
    return () => {
      clearTimeout(timeout);
      document.removeEventListener("visibilitychange", checkExpiry);
    };
  }, [guestSession]);

  // Initialize guest session check
  useEffect(() => {
    const initializeGuestSession = async () => {
      await checkGuestSession();
      setLoading(false);
    };

    initializeGuestSession();
  }, [checkGuestSession]);

  // Create guest session (called after successful QR scan)
  const createGuestSession = useCallback((sessionData) => {
    localStorage.setItem("guest_token", sessionData.token);
    localStorage.setItem("guest_session_id", sessionData.session_id);
    localStorage.setItem("guest_table_number", sessionData.table_number);
    localStorage.setItem("guest_expires_at", sessionData.expires_at);
    localStorage.setItem("guest_user", JSON.stringify(sessionData.user));
    
    setGuestSession({
      token: sessionData.token,
      sessionId: sessionData.session_id,
      tableNumber: sessionData.table_number,
      expiresAt: sessionData.expires_at
    });
  }, []);

  // Get guest session headers for API calls
  const getGuestHeaders = useCallback(() => {
    if (!guestSession?.token) return {};
    
    return {
      'Authorization': `Bearer ${guestSession.token}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
  }, [guestSession]);

  // Place order as guest
  const placeGuestOrder = useCallback(async (orderData) => {
    if (!guestSession) {
      throw new Error("No active guest session");
    }

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders`, {
        method: "POST",
        headers: getGuestHeaders(),
        credentials: "include",
        body: JSON.stringify({
          ...orderData,
          session_id: guestSession.sessionId,
          table_number: guestSession.tableNumber
        }),
      });

      if (!response.ok) {
        await handleGuestSessionResponse(response, guestSession.token);
        const errorData = await response.json();
        throw new Error(errorData.message || "Failed to place order");
      }

      return await response.json();
    } catch (error) {
      console.error("Error placing guest order:", error);
      throw error;
    }
  }, [guestSession, getGuestHeaders]);

  // Get orders for current session
  const getSessionOrders = useCallback(async () => {
    if (!guestSession) {
      throw new Error("No active guest session");
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/orders/session/${guestSession.sessionId}`,
        {
          method: "GET",
          headers: getGuestHeaders(),
          credentials: "include",
        }
      );

      if (!response.ok) {
        await handleGuestSessionResponse(response, guestSession.token);
        throw new Error("Failed to fetch session orders");
      }

      return await response.json();
    } catch (error) {
      console.error("Error fetching session orders:", error);
      throw error;
    }
  }, [guestSession, getGuestHeaders]);

  // Logout guest session
  const logoutGuest = useCallback(async () => {
    await logout();
    clearGuestSession();
  }, [clearGuestSession, logout]);

  // Get time remaining in session
  const getTimeRemaining = useCallback(() => {
    if (!guestSession?.expiresAt) return null;
    
    const expireDate = new Date(guestSession.expiresAt);
    const now = new Date();
    const diffMs = expireDate - now;
    
    if (diffMs <= 0) return null;
    
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return { hours, minutes, totalMinutes: Math.floor(diffMs / (1000 * 60)) };
  }, [guestSession]);

  const value = {
    guestSession,
    loading,
    isGuest: !!guestSession,
    createGuestSession,
    clearGuestSession,
    checkGuestSession,
    getGuestHeaders,
    placeGuestOrder,
    getSessionOrders,
    logoutGuest,
    getTimeRemaining,
  };

  return (
    <GuestContext.Provider value={value}>
      {children}
    </GuestContext.Provider>
  );
}

export function useGuest() {
  const context = useContext(GuestContext);
  if (context === undefined) {
    throw new Error("useGuest must be used within a GuestProvider");
  }
  return context;
}
