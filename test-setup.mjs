import { registerHooks } from "node:module";
import { extname } from "node:path";

const aliases = {
  // `next` has no "exports" map, so Node's ESM resolver can't find "next/server" without the extension.
  "next/server": "next/server.js",
  // "server-only" isn't installed on its own; Next aliases it to this empty module, so plain Node must too.
  "server-only": "next/dist/compiled/server-only/empty.js",
};

registerHooks({
  resolve(specifier, context, next) {
    const target = aliases[specifier] ?? specifier;
    // Our .ts sources import siblings without an extension, as Next's bundler allows; plain Node needs ".ts".
    // Only for imports from .ts files: packages in node_modules resolve their own extensionless requires.
    const fromSource = /\.m?tsx?$/.test(context.parentURL ?? "");
    return next(fromSource && target.startsWith(".") && !extname(target) ? `${target}.ts` : target, context);
  },
});
