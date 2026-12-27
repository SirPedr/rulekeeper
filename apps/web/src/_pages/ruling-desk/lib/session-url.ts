import { topicPath } from "@/entities/topic";

/** Next.js patches `history.replaceState`. Going through its router would remount the page and cut off the reply. */
export function showSessionInUrl(sessionId: string | undefined) {
  const path = sessionId ? topicPath(sessionId) : "/";
  if (location.pathname !== path) History.prototype.replaceState.call(history, history.state, "", path);
}
