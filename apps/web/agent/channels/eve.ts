import { createClerkClient } from "@clerk/backend";
import { type AuthFn, localDev } from "eve/channels/auth";
import { eveChannel } from "eve/channels/eve";

const clerkUser: AuthFn<Request> = async (request) => {
  const authorization = request.headers.get("authorization");
  if (!authorization) return null;

  const clerk = createClerkClient({
    secretKey: process.env.CLERK_SECRET_KEY,
    publishableKey: process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  });
  // Pass on only the bearer token, so a cookie alone never authenticates a request.
  const state = await clerk.authenticateRequest(new Request(request.url, { headers: { authorization } }));
  const userId = state.toAuth()?.userId;
  if (!userId) return null;

  return { authenticator: "clerk", principalId: userId, principalType: "user", attributes: {} };
};

export default eveChannel({ auth: [clerkUser, localDev()] });
