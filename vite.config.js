import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const input = Object.fromEntries(
  ["index", "privacy", "terms", "cookie-policy"].map(name =>
    [name, fileURLToPath(new URL(name + ".html", import.meta.url))])
);

// Keep the linked legal pages available in the static production output.
export default defineConfig({ build: { rollupOptions: { input } } });
