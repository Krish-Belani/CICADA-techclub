import { cpSync } from "node:fs";
// Keep Monaco and its workers on the same origin as the app.
cpSync("node_modules/monaco-editor/min/vs", "public/monaco/vs", {
  recursive: true,
});
cpSync("node_modules/monaco-editor/LICENSE", "public/monaco/LICENSE");
