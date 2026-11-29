// `next` has no "exports" map, so Node's ESM resolver can't find "next/server" without the extension.
import { registerHooks } from "node:module";
registerHooks({ resolve: (specifier, context, next) => next(specifier === "next/server" ? "next/server.js" : specifier, context) });
