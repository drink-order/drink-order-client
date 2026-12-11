import { useCallback, useEffect, useState } from "react";

const cacheKey = "order_location_verified_until";
const cacheDuration = 30 * 60 * 1000;
let pendingCheck;

async function verifyLocation() {
  if (!navigator.geolocation) {
    throw new Error("Geolocation is not supported by this browser.");
  }

  const { coords: { latitude, longitude } } = await new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, error => {
      const messages = {
        1: "Please allow location access to place an order.",
        2: "Location information is unavailable.",
        3: "Location request timed out.",
      };
      reject(new Error(messages[error.code] || "Unable to get your location."));
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  });

  const response = await fetch("/shop-location/api/location", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ latitude, longitude }),
  });
  const data = await response.json();
  if (!response.ok || data.status !== "success") {
    throw new Error(data.message || "You are too far from the shop to place an order.");
  }

  const verifiedUntil = Date.now() + cacheDuration;
  sessionStorage.setItem(cacheKey, String(verifiedUntil));
  return verifiedUntil;
}

export default function useOrderLocation(role, enabled = true) {
  const [verifiedUntil, setVerifiedUntil] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const checkLocation = useCallback(async () => {
    if (!role || role === "guest") return;

    const cachedUntil = Number(sessionStorage.getItem(cacheKey));
    if (cachedUntil > Date.now()) {
      setVerifiedUntil(cachedUntil);
      setError("");
      return;
    }

    setLoading(true);
    setError("");
    try {
      pendingCheck ??= verifyLocation().finally(() => { pendingCheck = null; });
      setVerifiedUntil(await pendingCheck);
    } catch (error) {
      setError(error.message || "Failed to verify location. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [role]);

  useEffect(() => {
    if (enabled) void checkLocation();
  }, [enabled, checkLocation]);

  useEffect(() => {
    if (!verifiedUntil) return;
    const timeout = setTimeout(() => setVerifiedUntil(0), Math.max(0, verifiedUntil - Date.now()));
    return () => clearTimeout(timeout);
  }, [verifiedUntil]);

  const canOrder = role === "guest" || verifiedUntil > Date.now();
  return { canOrder, loading, error, checkLocation };
}
