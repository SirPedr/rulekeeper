import { clerkMiddleware } from "@clerk/nextjs/server";
import "@/shared/config";

export default clerkMiddleware(async (auth) => {
  await auth.protect();
});

export const config = {
  matcher: [
    // Every page. Skips static files and /eve/, where agent/channels/eve.ts checks the caller.
    "/((?!_next|eve/|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/__clerk/(.*)",
  ],
};
