"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CodeMirror, { EditorView } from "@uiw/react-codemirror";
import { autocompletion } from "@codemirror/autocomplete";
import { lintGutter } from "@codemirror/lint";
import { javascript } from "@codemirror/lang-javascript";
import { html } from "@codemirror/lang-html";
import { oneDark } from "@codemirror/theme-one-dark";
import {
  tsAutocomplete,
  tsFacet,
  tsHover,
  tsLinter,
  tsSync,
} from "@valtown/codemirror-ts";
import { useTheme } from "nextra-theme-docs";
import { createRoot, type Root } from "react-dom/client";
import { createApp, type App as VueApp } from "vue/dist/vue.esm-bundler.js";
import {
  FRAMEWORK_ORDER,
  FRAMEWORK_TEMPLATES,
  type PlaygroundFramework,
} from "../lib/playground/templates";
import {
  compilePlaygroundCode,
  type CompiledPlaygroundResult,
} from "../lib/playground/compiler";
import { formatPlaygroundCode } from "../lib/playground/formatter";
import {
  getTsFilePath,
  getTypeScriptEnv,
} from "../lib/playground/ts-language-service";
import styles from "./playground.module.css";

type PreviewTab = "preview" | "css";

interface ErrorBoundaryProps {
  children: React.ReactNode;
  onError: (message: string) => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class PreviewErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    this.props.onError(error.message);
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

function formatCssForDisplay(css: string): string {
  if (!css.trim()) {
    return "/* No CSS rules generated yet */";
  }
  return css;
}

export default function Playground() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [framework, setFramework] = useState<PlaygroundFramework>("react");
  const [activeTab, setActiveTab] = useState<PreviewTab>("preview");
  const [codeByFramework, setCodeByFramework] = useState<
    Record<PlaygroundFramework, string>
  >({
    react: FRAMEWORK_TEMPLATES.react.code,
    vue: FRAMEWORK_TEMPLATES.vue.code,
    ts: FRAMEWORK_TEMPLATES.ts.code,
  });
  const [compiled, setCompiled] = useState<CompiledPlaygroundResult | null>(
    null
  );
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [formatStatus, setFormatStatus] = useState<string | null>(null);

  const previewHostRef = useRef<HTMLDivElement | null>(null);
  const shadowRootRef = useRef<ShadowRoot | null>(null);
  const reactRootRef = useRef<Root | null>(null);
  const vueAppRef = useRef<VueApp | null>(null);

  const currentCode = codeByFramework[framework];
  const currentTemplate = FRAMEWORK_TEMPLATES[framework];

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const timer = window.setTimeout(() => {
      setRuntimeError(null);
      const result = compilePlaygroundCode(framework, currentCode);
      setCompiled(result);
    }, 150);

    return () => window.clearTimeout(timer);
  }, [mounted, framework, currentCode]);

  useEffect(() => {
    if (!mounted) return;

    const host = previewHostRef.current;
    if (!host) return;

    const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
    shadowRootRef.current = shadow;

    const cleanupMountedApps = () => {
      if (reactRootRef.current) {
        reactRootRef.current.unmount();
        reactRootRef.current = null;
      }
      if (vueAppRef.current) {
        vueAppRef.current.unmount();
        vueAppRef.current = null;
      }
      shadow.innerHTML = "";
    };

    if (!compiled || compiled.error) {
      cleanupMountedApps();
      return;
    }

    cleanupMountedApps();

    const styleElement = document.createElement("style");
    styleElement.textContent = compiled.css.replace(/:root\b/g, ":host");
    shadow.appendChild(styleElement);

    const mountNode = document.createElement("div");
    shadow.appendChild(mountNode);

    try {
      if (compiled.framework === "react" && compiled.reactComponent) {
        const Component = compiled.reactComponent;
        const root = createRoot(mountNode);
        reactRootRef.current = root;
        root.render(
          <PreviewErrorBoundary onError={(msg) => setRuntimeError(msg)}>
            <Component />
          </PreviewErrorBoundary>
        );
      } else if (compiled.framework === "vue" && compiled.vueComponent) {
        const app = createApp(compiled.vueComponent);
        app.config.errorHandler = (err) => {
          setRuntimeError(err instanceof Error ? err.message : String(err));
        };
        vueAppRef.current = app;
        app.mount(mountNode);
      } else if (compiled.framework === "ts" && compiled.vanillaRender) {
        compiled.vanillaRender(mountNode);
      }
    } catch (err) {
      setRuntimeError(err instanceof Error ? err.message : String(err));
    }

    return () => {
      cleanupMountedApps();
    };
  }, [mounted, compiled]);

  const editorExtensions = useMemo(() => {
    const surfaceTheme = EditorView.theme({
      "&": {
        backgroundColor: "var(--pg-bg)",
      },
      ".cm-scroller": {
        backgroundColor: "var(--pg-bg)",
      },
      ".cm-gutters": {
        backgroundColor: "var(--pg-surface)",
        borderRight: "1px solid var(--pg-border)",
        color: "var(--pg-muted)",
      },
      ".cm-activeLine": {
        backgroundColor: "rgba(128, 128, 128, 0.08)",
      },
      ".cm-activeLineGutter": {
        backgroundColor: "rgba(128, 128, 128, 0.12)",
      },
    });

    if (framework === "vue") {
      return [html(), surfaceTheme];
    }

    const baseExtensions = [
      javascript({ jsx: framework === "react", typescript: true }),
      surfaceTheme,
    ];

    if (!mounted) {
      return baseExtensions;
    }

    const tsPath = getTsFilePath(framework);
    if (!tsPath) {
      return baseExtensions;
    }

    const env = getTypeScriptEnv();

    return [
      ...baseExtensions,
      tsFacet.of({ env, path: tsPath }),
      tsSync(),
      tsLinter(),
      lintGutter(),
      autocompletion({
        override: [tsAutocomplete()],
      }),
      tsHover(),
    ];
  }, [framework, mounted]);

  const handleCodeChange = (value: string) => {
    setCodeByFramework((prev) => ({
      ...prev,
      [framework]: value,
    }));
  };

  const handleReset = () => {
    setCodeByFramework((prev) => ({
      ...prev,
      [framework]: FRAMEWORK_TEMPLATES[framework].code,
    }));
  };

  const handleFormat = useCallback(async () => {
    try {
      const formatted = await formatPlaygroundCode(framework, currentCode);
      setCodeByFramework((prev) => ({
        ...prev,
        [framework]: formatted,
      }));
      setFormatStatus("Formatted");
      window.setTimeout(() => setFormatStatus(null), 1500);
    } catch {
      setFormatStatus("Fix syntax to format");
      window.setTimeout(() => setFormatStatus(null), 2000);
    }
  }, [framework, currentCode]);

  const handleEditorKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      void handleFormat();
    }
  };

  const displayError = compiled?.error ?? runtimeError;

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarLeft}>
          <label htmlFor="playground-framework" className={styles.label}>
            Template
          </label>
          <select
            id="playground-framework"
            className={styles.select}
            value={framework}
            onChange={(e) =>
              setFramework(e.target.value as PlaygroundFramework)
            }
          >
            {FRAMEWORK_ORDER.map((id) => (
              <option key={id} value={id}>
                {FRAMEWORK_TEMPLATES[id].label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className={styles.button}
            onClick={() => void handleFormat()}
            title="Format with Prettier (Ctrl+S / Cmd+S)"
          >
            {formatStatus ?? "Format"}
          </button>
          <button
            type="button"
            className={styles.button}
            onClick={handleReset}
          >
            Reset
          </button>
        </div>

        <div className={styles.toolbarRight}>
          <div className={styles.tabs} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "preview"}
              className={`${styles.tab} ${
                activeTab === "preview" ? styles.tabActive : ""
              }`}
              onClick={() => setActiveTab("preview")}
            >
              Preview
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "css"}
              className={`${styles.tab} ${
                activeTab === "css" ? styles.tabActive : ""
              }`}
              onClick={() => setActiveTab("css")}
            >
              Compiled CSS ({compiled?.ruleCount ?? 0})
            </button>
          </div>
        </div>
      </div>

      <div className={styles.workspace}>
        <section className={`${styles.pane} ${styles.editorPane}`}>
          <div className={styles.paneHeader}>
            <span>{currentTemplate.filename}</span>
            <span>{currentTemplate.label}</span>
          </div>
          <div className={styles.editorBody} onKeyDown={handleEditorKeyDown}>
            {mounted ? (
              <CodeMirror
                value={currentCode}
                height="100%"
                theme={resolvedTheme === "dark" ? oneDark : "light"}
                extensions={editorExtensions}
                onChange={handleCodeChange}
                basicSetup={{
                  lineNumbers: true,
                  foldGutter: true,
                  autocompletion: true,
                }}
              />
            ) : null}
          </div>
        </section>

        <section className={styles.pane}>
          <div className={styles.paneHeader}>
            <span>
              {activeTab === "preview" ? "Live Preview" : "Generated Atomic CSS"}
            </span>
            <span>
              {compiled ? `${compiled.ruleCount} rules` : "Compiling..."}
            </span>
          </div>
          <div className={styles.previewBody}>
            {displayError ? (
              <div className={styles.errorBox}>{displayError}</div>
            ) : null}
            <div
              ref={previewHostRef}
              className={styles.previewHost}
              style={{
                display:
                  !displayError && activeTab === "preview" ? undefined : "none",
              }}
            />
            {!displayError && activeTab === "css" ? (
              <pre className={styles.cssView}>
                {formatCssForDisplay(compiled?.css ?? "")}
              </pre>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
