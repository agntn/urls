import oxfmt from "@agntn/ox/oxfmt";
import oxlint from "@agntn/ox/oxlint";
import { defineConfig } from "vite-plus";

export default defineConfig({
  /** A docs test shouldn't need a Nuxt build. */
  tsconfig: "tsconfig.json",
  fmt: { ...oxfmt, ignorePatterns: ["docs"] },
  lint: {
    ...oxlint,
    rules: {
      ...oxlint.rules,
      "typescript/prefer-readonly-parameter-types": [
        "error",
        {
          allow: [
            { from: "file", name: "ToolResult" },
            {
              from: "package",
              name: ["ExtensionAPI", "ToolDefinition"],
              package: "@earendil-works/pi-coding-agent",
            },
            {
              from: "package",
              name: ["ExtensionAPI", "Theme", "ToolDefinition"],
              package: "@oh-my-pi/pi-coding-agent",
            },
            {
              from: "lib",
              name: [
                "AbortSignal",
                "Headers",
                "ReadableStream",
                "ReadonlyMap",
                "RegExp",
                "Request",
                "RequestInit",
                "Uint8Array",
                "URL",
              ],
            },
            { from: "package", name: "Client", package: "@modelcontextprotocol/client" },
            /** Callers don't mutate these instances. */
            { from: "file", name: ["Provider", "UrlCollector", "UrlsError"] },
          ],
          ignoreInferredTypes: true,
        },
      ],
    },
    overrides: [
      {
        /** Subprocess evals are plain JavaScript with no type information. */
        files: ["test/eval-*.mjs"],
        rules: {
          "typescript/no-unsafe-argument": "off",
          "typescript/no-unsafe-assignment": "off",
          "typescript/no-unsafe-call": "off",
          "typescript/no-unsafe-member-access": "off",
          "typescript/no-unsafe-return": "off",
        },
      },
    ],
    ignorePatterns: ["dist", "coverage", "docs"],
  },
  test: {
    setupFiles: ["./test/setup.ts"],
  },
});
