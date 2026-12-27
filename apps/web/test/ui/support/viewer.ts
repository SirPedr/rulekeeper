/** Who is signed in. */
export const viewer = { userId: "", token: "" };

export function signIn(userId: string) {
  viewer.userId = userId;
  viewer.token = `session-token-of-${userId}`;
}
