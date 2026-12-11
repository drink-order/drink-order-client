"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import { expireGuestSession, guestSessionExpiredEvent, handleGuestSessionResponse, hasGuestSessionExpired, unauthenticatedPath } from "../../utils/guestSession";

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const setAuthenticatedSession = useCallback((token, authenticatedUser) => {
    localStorage.removeItem("guest_session_expired");
    localStorage.setItem("auth_token", token);
    setUser(authenticatedUser);
  }, []);

  const restoreCachedGuest = useCallback((token) => {
    try {
      if (token && token === localStorage.getItem("guest_token") &&
          new Date(localStorage.getItem("guest_expires_at")).getTime() > Date.now()) {
        const cachedGuest = JSON.parse(localStorage.getItem("guest_user"));
        if (cachedGuest?.role === "guest") {
          setUser(cachedGuest);
          return cachedGuest;
        }
      }
    } catch (error) {
      console.warn("Could not restore guest account:", error);
    }
    setUser(null);
    return null;
  }, []);

  // Extract checkAuth as a reusable function
  const checkAuth = useCallback(async () => {
    if (typeof window === 'undefined') return null; // Server-side check

    try {
      const token = localStorage.getItem("auth_token");

      if (!token) {
        setUser(null);
        return null;
      }

      if (hasGuestSessionExpired(token) && expireGuestSession(token)) return null;

      // Verify token with Laravel API
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/user`,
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

      // A QR login may have replaced the token while this request was in flight.
      if (localStorage.getItem("auth_token") !== token) return null;

      if (response.ok) {
        const userData = await response.json();
        if (localStorage.getItem("auth_token") !== token) return null;
        localStorage.removeItem("guest_session_expired");
        setUser(userData);
        return userData;
      }

      if (response.status === 401 || response.status === 403) {
        if (await handleGuestSessionResponse(response, token)) return null;
        if (localStorage.getItem("auth_token") !== token) return null;
        localStorage.removeItem("auth_token");
        localStorage.removeItem("guest_token");
        localStorage.removeItem("guest_session_id");
        localStorage.removeItem("guest_table_number");
        localStorage.removeItem("guest_expires_at");
        localStorage.removeItem("guest_user");
        setUser(null);
        return null;
      }

      // Keep a locally valid QR guest while the API is temporarily unavailable.
      return restoreCachedGuest(token);
    } catch (error) {
      console.error("Authentication check failed:", error);
      return restoreCachedGuest(localStorage.getItem("auth_token"));
    }
  }, [restoreCachedGuest]);

  useEffect(() => {
    const handleExpiry = () => {
      setUser(null);
      if (window.location.pathname !== "/guest-login") router.replace("/session-expired");
    };
    window.addEventListener(guestSessionExpiredEvent, handleExpiry);
    if (["/account", "/notification"].includes(window.location.pathname) &&
        !localStorage.getItem("auth_token") && unauthenticatedPath() === "/session-expired") {
      handleExpiry();
    }
    return () => window.removeEventListener(guestSessionExpiredEvent, handleExpiry);
  }, [router]);

  // Check if user is authenticated on initial load
  useEffect(() => {
    const initializeAuth = async () => {
      await checkAuth();
      setLoading(false);
    };

    initializeAuth();
  }, [checkAuth]);

  // Helper function to check if input is email
  const isEmail = (value) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  };

  // Helper function to normalize Cambodian phone number
  const normalizePhoneNumber = (phone) => {
    if (!phone) return phone;
    
    // Remove any spaces, dashes, or other characters except + and digits
    const cleaned = phone.replace(/[^\d+]/g, '');
    
    // If starts with 0, replace with +855
    if (cleaned.startsWith('0')) {
      return '+855' + cleaned.slice(1);
    }
    
    // If starts with +855, keep as is
    if (cleaned.startsWith('+855')) {
      return cleaned;
    }
    
    // If starts with 855, add +
    if (cleaned.startsWith('855')) {
      return '+' + cleaned;
    }
    
    // If just the number without country code, add +855
    if (cleaned.length >= 8 && cleaned.length <= 9 && !cleaned.includes('+')) {
      return '+855' + cleaned;
    }
    
    return cleaned;
  };

  // Updated login function to handle both email and phone
  const login = async (loginData) => {
    try {
      // Transform the data to match Laravel expectations
      let requestBody;
      
      if (typeof loginData === 'object' && loginData.identifier) {
        // New format: { identifier: "email@example.com" or "012345678", password: "password" }
        const identifier = loginData.identifier.trim();
        
        console.log("=== LOGIN DEBUG ===");
        console.log("Original identifier:", identifier);
        
        if (isEmail(identifier)) {
          requestBody = {
            email: identifier.toLowerCase(),
            password: loginData.password
          };
          console.log("Detected as email");
        } else {
          // Normalize phone number for backend
          const normalizedPhone = normalizePhoneNumber(identifier);
          requestBody = {
            phone: normalizedPhone,
            password: loginData.password
          };
          console.log("Detected as phone, normalized to:", normalizedPhone);
        }
      } else if (typeof loginData === 'string') {
        // Old format: login(email, password) - keep for backward compatibility
        const email = loginData;
        const password = arguments[1];
        requestBody = { email, password };
        console.log("Legacy email format");
      } else {
        // Direct object format: { email: "...", password: "..." } or { phone: "...", password: "..." }
        requestBody = loginData;
        console.log("Direct object format");
      }

      console.log("==================");

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        credentials: "include",
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        return { 
          success: false, 
          error: data.message,
          errors: data.errors
        };
      }

      setAuthenticatedSession(data.token, data.user);
      return { success: true, user: data.user };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  };

  // Register function
  const register = async (userData) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/register`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(userData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return { 
          success: false, 
          error: data.message,
          errors: data.errors
        };
      }

      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Send OTP function - updated to include password parameter
  const sendOTP = async (phoneNumber, name, password = null) => {
    try {
      const requestBody = { 
        phone: phoneNumber,
        name: name
      };
      
      // Add password if provided (for registration flow)
      if (password) {
        requestBody.password = password;
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/send-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(requestBody),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return { 
          success: false, 
          error: data.message,
          errors: data.errors
        };
      }

      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  // Verify OTP function - updated to include password
  const verifyOTP = async (phoneNumber, otp, userData = null) => {
    try {
      const requestBody = {
        phone: phoneNumber,
        otp: otp,
      };
      
      // If userData is provided, it's for registration
      if (userData) {
        requestBody.name = userData.name;
        
        // Get password from sessionStorage if available
        const tempPassword = sessionStorage.getItem('temp_registration_password');
        if (tempPassword) {
          requestBody.password = tempPassword;
          // Clear the temporary password
          sessionStorage.removeItem('temp_registration_password');
        }
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/verify-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          credentials: "include",
          body: JSON.stringify(requestBody),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return { 
          success: false, 
          error: data.message,
          errors: data.errors
        };
      }

      // If verification is successful, store the token and user
      if (data.token) {
        setAuthenticatedSession(data.token, data.user);
      }

      return { success: true, user: data.user };
    } catch (error) {
      console.error('OTP verification error:', error);
      return { success: false, error: error.message };
    }
  };

  // Google login function
  const googleLogin = () => {
    if (typeof window === 'undefined') return;
    
    const googleLoginUrl = `${process.env.NEXT_PUBLIC_API_URL}/auth/google`;
    
    // Only store redirect URL if it's not a sign-in related page
    const currentPath = window.location.pathname;
    if (currentPath !== '/sign-in' && currentPath !== '/sign-up' && currentPath !== '/auth/callback') {
      localStorage.setItem('auth_redirect_url', currentPath);
    } else {
      // Remove any existing redirect URL if we're on auth pages
      localStorage.removeItem('auth_redirect_url');
    }
    
    window.location.href = googleLoginUrl;
  };

  // Logout function
  const logout = async () => {
    try {
      const token = localStorage.getItem("auth_token");

      if (token) {
        // Call logout endpoint
        await fetch(`${process.env.NEXT_PUBLIC_API_URL}/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          credentials: "include",
        });
      }
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      // Clear local storage and state regardless of API response
      localStorage.removeItem("guest_session_expired");
      localStorage.removeItem("auth_token");
      localStorage.removeItem("guest_token");
      localStorage.removeItem("guest_session_id");
      localStorage.removeItem("guest_table_number");
      localStorage.removeItem("guest_expires_at");
      localStorage.removeItem("guest_user");
      localStorage.removeItem("table_number");
      localStorage.removeItem("session_id");
      localStorage.removeItem("user_role");
      setUser(null);
      router.push("/sign-in");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        sendOTP,
        verifyOTP,
        googleLogin,
        checkAuth,
        setAuthenticatedSession,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
