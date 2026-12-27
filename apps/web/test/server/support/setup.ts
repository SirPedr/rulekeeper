import { AsyncLocalStorage } from "node:async_hooks";

// Next.js expects this as a global.
Object.assign(globalThis, { AsyncLocalStorage });
