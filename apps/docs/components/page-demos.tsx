"use client";

import React, { useState } from "react";
import { FeatureDemo, type DemoScene } from "./feature-demo";
import {
  DEFINING_STYLES_SCENES,
  DEFINING_THEMES_SCENES,
  DEFINING_VARS_SCENES,
  GLOBAL_STYLES_SCENES,
  KEYFRAMES_SCENES,
  USING_STYLES_SCENES,
  USING_VARS_SCENES,
} from "../lib/demos/page-demos";

const BASE_CARD_STYLE: React.CSSProperties = {
  padding: "18px 20px",
  borderRadius: "10px",
  backgroundColor: "#171717",
  border: "1px solid #262626",
  color: "#f3f4f6",
  fontFamily: "system-ui, sans-serif",
};

const BASE_BUTTON_STYLE: React.CSSProperties = {
  marginTop: "12px",
  padding: "8px 16px",
  borderRadius: "6px",
  backgroundColor: "#262626",
  color: "#e5e7eb",
  fontWeight: 600,
  fontSize: "13px",
  border: "1px solid #404040",
  cursor: "pointer",
};

export function DefiningStylesDemo() {
  return (
    <FeatureDemo
      scenes={DEFINING_STYLES_SCENES}
      ariaLabel="Defining styles interactive demo"
      renderPreview={(scene: DemoScene, hoverSimulated: boolean) => {
        if (scene.meta?.pending) {
          return (
            <div style={BASE_CARD_STYLE}>
              <p style={{ margin: 0 }}>Hello VaporCSS</p>
              <button type="button" style={BASE_BUTTON_STYLE}>
                Click me
              </button>
            </div>
          );
        }

        return (
          <div className={scene.classMap.container}>
            <p>Hello VaporCSS</p>
            <button
              type="button"
              className={scene.classMap.button}
              style={
                hoverSimulated ? { backgroundColor: "#818cf8" } : undefined
              }
            >
              Click me
            </button>
          </div>
        );
      }}
    />
  );
}

export function UsingStylesDemo() {
  const [variant, setVariant] = useState<"primary" | "secondary">("primary");

  return (
    <FeatureDemo
      scenes={USING_STYLES_SCENES}
      ariaLabel="Using styles interactive demo"
      renderPreview={(scene: DemoScene) => {
        if (scene.meta?.pending) {
          return (
            <div style={BASE_CARD_STYLE}>
              <p style={{ margin: 0 }}>Co-located component styles</p>
              <button type="button" style={BASE_BUTTON_STYLE}>
                Click me
              </button>
            </div>
          );
        }

        const mode = scene.meta?.mode as string | undefined;

        if (mode === "variants") {
          const activeClass =
            variant === "primary"
              ? scene.classMap.primary
              : scene.classMap.secondary;
          return (
            <div
              style={{
                padding: "18px",
                borderRadius: "10px",
                background: "#18181b",
                border: "1px solid #27272a",
                color: "#f4f4f5",
              }}
            >
              <p style={{ margin: 0, fontSize: "13px", color: "#a1a1aa" }}>
                Variant: <strong style={{ color: "#fff" }}>{variant}</strong>
              </p>
              <button
                type="button"
                className={`${scene.classMap.base} ${activeClass}`}
                onClick={() =>
                  setVariant((prev) =>
                    prev === "primary" ? "secondary" : "primary"
                  )
                }
              >
                Toggle Variant
              </button>
            </div>
          );
        }

        if (mode === "keyframes") {
          return (
            <div className={scene.classMap.panel}>
              <p style={{ margin: 0, fontWeight: 600 }}>Animated Panel</p>
              <button
                type="button"
                className={`${scene.classMap.base} ${scene.classMap.primary}`}
              >
                Action
              </button>
            </div>
          );
        }

        return (
          <div className={scene.classMap.container}>
            <p style={{ margin: 0 }}>Co-located component styles</p>
            <button type="button" className={scene.classMap.button}>
              Click me
            </button>
          </div>
        );
      }}
    />
  );
}

export function KeyframesDemo() {
  return (
    <FeatureDemo
      scenes={KEYFRAMES_SCENES}
      ariaLabel="Keyframes interactive demo"
      renderPreview={(scene: DemoScene) => {
        if (scene.meta?.pending) {
          return (
            <div style={BASE_CARD_STYLE}>
              <div style={{ fontWeight: 700, fontSize: "15px" }}>
                Animated Card
              </div>
              <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#9ca3af" }}>
                Scoped @keyframes compiled at build time.
              </p>
            </div>
          );
        }

        return (
          <div className={scene.classMap.card}>
            <div style={{ fontWeight: 700, fontSize: "15px" }}>
              {String(scene.meta?.label ?? "Animated Card")}
            </div>
            <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#9ca3af" }}>
              Scoped @keyframes compiled at build time.
            </p>
          </div>
        );
      }}
    />
  );
}

export function GlobalStylesDemo() {
  return (
    <FeatureDemo
      scenes={GLOBAL_STYLES_SCENES}
      ariaLabel="Global styles interactive demo"
      renderPreview={(scene: DemoScene) => {
        const hasLink = Boolean(scene.meta?.hasLink);
        return (
          <div
            style={{
              padding: "18px",
              borderRadius: "10px",
              background: "#171717",
              border: "1px solid #262626",
              color: "#f3f4f6",
              fontFamily: "system-ui, sans-serif",
              boxSizing: "border-box",
            }}
          >
            <div style={{ fontSize: "11px", color: "#9ca3af", marginBottom: "6px" }}>
              :root &amp; global reset preview
            </div>
            <p style={{ margin: 0, fontSize: "14px", lineHeight: 1.5 }}>
              Unscoped rules are written directly into{" "}
              <code style={{ color: "#38bdf8" }}>vapor.css</code>.
            </p>
            {hasLink ? (
              <a
                href="#global-preview"
                onClick={(e) => e.preventDefault()}
                style={{
                  display: "inline-block",
                  marginTop: "10px",
                  color: "#38bdf8",
                  fontSize: "13px",
                  fontWeight: 600,
                  textDecoration: "underline",
                }}
              >
                Global styled link →
              </a>
            ) : null}
          </div>
        );
      }}
    />
  );
}

export function DefiningVarsDemo() {
  return (
    <FeatureDemo
      scenes={DEFINING_VARS_SCENES}
      ariaLabel="Defining CSS variables interactive demo"
      renderPreview={(scene: DemoScene) => {
        if (scene.meta?.pending) {
          return (
            <div style={BASE_CARD_STYLE}>
              <p style={{ margin: 0, fontWeight: 600 }}>Scoped CSS Variable</p>
              <p style={{ margin: "4px 0 0", fontSize: "12px", opacity: 0.7 }}>
                Waiting for defineVar...
              </p>
              <button type="button" style={BASE_BUTTON_STYLE}>
                Click me
              </button>
            </div>
          );
        }

        return (
          <div className={scene.classMap.container}>
            <p style={{ margin: 0, fontWeight: 600 }}>Scoped CSS Variable</p>
            <p style={{ margin: "4px 0 0", fontSize: "12px", opacity: 0.85 }}>
              Fallback: {String(scene.meta?.fallbackLabel ?? "indigo")}
            </p>
            <button type="button" className={scene.classMap.button}>
              Click me
            </button>
          </div>
        );
      }}
    />
  );
}

export function UsingVarsDemo() {
  const [active, setActive] = useState(true);

  return (
    <FeatureDemo
      scenes={USING_VARS_SCENES}
      ariaLabel="Using CSS variables interactive demo"
      renderPreview={(scene: DemoScene) => {
        if (scene.meta?.pending) {
          return (
            <div style={BASE_CARD_STYLE}>
              <p style={{ margin: 0, fontWeight: 600 }}>
                Static [primary] Override
              </p>
              <button type="button" style={BASE_BUTTON_STYLE}>
                Overridden Button
              </button>
            </div>
          );
        }

        const inlineMode = Boolean(scene.meta?.inlineMode);
        const varName = scene.meta?.varName as string | undefined;

        const inlineStyle =
          inlineMode && varName
            ? ({ [varName]: active ? "crimson" : undefined } as React.CSSProperties)
            : undefined;

        return (
          <div className={scene.classMap.container}>
            <p style={{ margin: 0, fontWeight: 600 }}>
              {inlineMode
                ? `Inline Override (${active ? "crimson" : "indigo"})`
                : "Static [primary] Override"}
            </p>
            <button
              type="button"
              className={scene.classMap.button}
              style={inlineStyle}
              onClick={inlineMode ? () => setActive((prev) => !prev) : undefined}
            >
              {inlineMode ? "Click to Toggle" : "Overridden Button"}
            </button>
          </div>
        );
      }}
    />
  );
}

export function DefiningThemesDemo() {
  return (
    <FeatureDemo
      scenes={DEFINING_THEMES_SCENES}
      ariaLabel="Defining themes interactive demo"
      renderPreview={(scene: DemoScene) => {
        if (scene.meta?.pending) {
          return (
            <div style={BASE_CARD_STYLE}>
              <div style={{ fontSize: "12px", color: "#9ca3af", fontWeight: 600 }}>
                Theme Preview
              </div>
              <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#9ca3af" }}>
                Waiting for defineTheme...
              </p>
            </div>
          );
        }

        const step = scene.meta?.step as string | undefined;
        const themeObj = scene.meta?.themeObject as
          | {
              composition?: { stack?: string };
              block?: { card?: string };
            }
          | undefined;

        if (step === "tokens") {
          return (
            <div
              style={{
                padding: "18px",
                borderRadius: "10px",
                background: "#171717",
                border: "1px solid #262626",
                color: "#f3f4f6",
                fontFamily: "system-ui, sans-serif",
              }}
            >
              <div style={{ fontSize: "12px", color: "#38bdf8", fontWeight: 600 }}>
                @layer theme
              </div>
              <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#9ca3af" }}>
                Tokens emitted on :where(:root)
              </p>
            </div>
          );
        }

        const classNames = [
          themeObj?.composition?.stack ?? "",
          themeObj?.block?.card ?? "",
          step === "override" ? scene.classMap.highlight ?? "" : "",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <div className={classNames}>
            <strong style={{ fontSize: "14px" }}>
              {step === "override"
                ? "CUBE Layers + theme.keyframes"
                : "CUBE Composition + Block"}
            </strong>
            <span style={{ fontSize: "12.5px", opacity: 0.85 }}>
              {step === "override"
                ? "Unlayered defineStyles overrides @layer tokens cleanly."
                : "Stacked via @layer composition and @layer block."}
            </span>
          </div>
        );
      }}
    />
  );
}
