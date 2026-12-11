export const guestSessionExpiredEvent = "guestSessionExpired";

export function clearGuestStorage() {
  const guestToken = localStorage.getItem("guest_token");
  if (guestToken && localStorage.getItem("auth_token") === guestToken) {
    ["auth_token", "table_number", "session_id", "user_role"].forEach(key => localStorage.removeItem(key));
  }
  ["guest_token", "guest_session_id", "guest_table_number", "guest_expires_at", "guest_user"]
    .forEach(key => localStorage.removeItem(key));
}

export function hasGuestSessionExpired(token) {
  const expiresAt = localStorage.getItem("guest_expires_at");
  return Boolean(token && token === localStorage.getItem("guest_token") &&
    expiresAt && Date.parse(expiresAt) <= Date.now());
}

export function expireGuestSession(token) {
  if (!token || token !== localStorage.getItem("auth_token") ||
      token !== localStorage.getItem("guest_token")) return false;

  localStorage.setItem("guest_session_expired", "1");
  clearGuestStorage();
  window.dispatchEvent(new Event(guestSessionExpiredEvent));
  return true;
}

export async function handleGuestSessionResponse(response, token) {
  if (response.status !== 401 || !token || localStorage.getItem("guest_token") !== token) return false;
  const data = await response.clone().json().catch(() => null);
  if (data?.session_expired || hasGuestSessionExpired(token)) {
    return expireGuestSession(token) || localStorage.getItem("guest_session_expired") === "1";
  }
  return false;
}

export function unauthenticatedPath() {
  return localStorage.getItem("guest_session_expired") === "1" ? "/session-expired" : "/sign-in";
}
