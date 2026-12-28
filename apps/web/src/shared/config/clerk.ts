// While Vercel knows the project by a vercel.app address, Clerk routes sign-in through /__clerk on this site. Nothing
// answers there on our own domain, so signing in would loop. Clerk reads this on each request and has no option for it.
process.env.CLERK_DISABLE_AUTO_PROXY = "1";
