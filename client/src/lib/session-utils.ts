// Generate a unique session ID for anonymous users
export function getSessionId(): string {
  const STORAGE_KEY = 'buynothing-session-id';
  
  // Check if we already have a session ID
  let sessionId = localStorage.getItem(STORAGE_KEY);
  
  if (!sessionId) {
    // Generate a new unique session ID
    sessionId = `anon_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem(STORAGE_KEY, sessionId);
  }
  
  return sessionId;
}

// Get user ID - either authenticated user ID or "guest" for anonymous users
export function getUserId(authenticatedUserId?: string): string {
  if (authenticatedUserId) {
    return authenticatedUserId;
  }
  
  // Use simple "guest" identifier for all unauthenticated users
  return "guest";
}