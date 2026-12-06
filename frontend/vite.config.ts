import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: "src/main.ts",
      formats: ["es"],
      fileName: () => "kilocalm-identities.js",
    },
    outDir: "../custom_components/kilocalm/frontend",
    emptyOutDir: true,
    sourcemap: false,
    target: "es2022",
    minify: "esbuild",
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
