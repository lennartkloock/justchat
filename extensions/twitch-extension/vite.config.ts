import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [
        {
            name: "watch-manifest",
            buildStart() {
                this.addWatchFile(
                    resolve(import.meta.dirname, "public/manifest.json"),
                );
            },
        },
    ],
    build: {
        lib: {
            entry: resolve(import.meta.dirname, "src/index.ts"),
            formats: ["es"],
            fileName: "index",
        },
        rolldownOptions: {
            output: {
                codeSplitting: false,
            },
        },
    },
});
