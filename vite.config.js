import { fileURLToPath, URL } from "node:url";
import { resolve, dirname } from "node:path";
import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";
import VueI18nPlugin from "@intlify/unplugin-vue-i18n/vite";

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          // declare openfoodfacts webcomponents as custom elements
          // See https://github.com/openfoodfacts/openfoodfacts-webcomponents for source
          isCustomElement: (tag) =>
            tag === "barcode-scanner" ||
            tag.startsWith("robotoff-") ||
            tag.startsWith("off-"),
        },
      },
    }),
    VueI18nPlugin({
      runtimeOnly: false,
      include: resolve(
        dirname(fileURLToPath(import.meta.url)),
        "./src/i18n/locales/**",
      ),
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  optimizeDeps: {
    // pre-bundling breaks the URLs tapirscan uses to load its worker and WASM
    exclude: ["tapirscan"],
  },
});
