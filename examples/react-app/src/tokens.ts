import { defineGlobalStyles, defineStyles } from "vaporcss";

defineGlobalStyles({
  "*, *::before, *::after": {
    boxSizing: "border-box",
  },
  body: {
    margin: 0,
    minHeight: "100vh",
    fontFamily:
      'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    backgroundColor: "#0b1120",
    color: "#e2e8f0",
    WebkitFontSmoothing: "antialiased",
  },
  code: {
    fontFamily:
      'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
    backgroundColor: "rgba(148, 163, 184, 0.14)",
    padding: "2px 6px",
    borderRadius: "4px",
    fontSize: "0.9em",
    color: "#7dd3fc",
  },
});

export const unusedStyles = defineStyles({
  ghost: {
    color: "#ef4444",
  },
});
