import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Everything is inlined into one HTML file, so a build can be sent to a playtester as is.
export default defineConfig({ plugins: [viteSingleFile()] });
