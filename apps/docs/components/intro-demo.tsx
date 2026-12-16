"use client";

import React, { useEffect, useMemo, useState } from "react";
import { tokenizeCssLine, tokenizeTsLine, type HighlightToken } from "../lib/intro-demo/highlight";
import { INTRO_SCENES, type IntroScene, type SourceLine } from "../lib/intro-demo/scenes";
import styles from "./intro-demo.module.css";

type RightPaneTab = "render" | "js" | "css";

const TYPING_INTERVAL_MS = 24;
const CHARS_PER_TICK = 2;
const HOLD_DURATION_MS = 2600;
const SIMULATED_HOVER_DELAY_MS = 450;

function getHighlightedCharTotal(lines: SourceLine[]): number {
  let total = 0;
  for (const line of lines) {
    if (line.highlight) {
      total += line.text.length + 1;
    }
  }
  return total;
}

interface VisibleSourceLine {
  lineNumber: number;
  text: string;
  highlight: boolean;
  showCursor: boolean;
}

function computeVisibleLines(
  lines: SourceLine[],
  typedChars: number,
  isTypingDone: boolean
): VisibleSourceLine[] {
  let remaining = typedChars;
  let lastHighlightedIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    if (lines[i].highlight) {
      lastHighlightedIndex = i;
    }
  }

  const visible: VisibleSourceLine[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (!line.highlight) {
      visible.push({
        lineNumber: i + 1,
        text: line.text,
        highlight: false,
        showCursor: false,
      });
      continue;
    }

    if (isTypingDone) {
      visible.push({
        lineNumber: i + 1,
        text: line.text,
        highlight: true,
        showCursor: i === lastHighlightedIndex,
      });
      continue;
    }

    if (remaining <= 0) {
      continue;
    }

    const lineLen = line.text.length;
    if (remaining >= lineLen + 1) {
      remaining -= lineLen + 1;
      visible.push({
        lineNumber: i + 1,
        text: line.text,
        highlight: true,
        showCursor: false,
      });
    } else {
      visible.push({
        lineNumber: i + 1,
        text: line.text.slice(0, remaining),
        highlight: true,
        showCursor: true,
      });
      remaining = 0;
    }
  }

  return visible;
}

function renderTokens(tokens: HighlightToken[]): React.ReactNode {
  return tokens.map((token, idx) => (
    <span key={idx} className={styles[`tok_${token.kind}`]}>
      {token.text}
    </span>
  ));
}

function CodeView({
  code,
  language,
}: {
  code: string;
  language: "ts" | "css";
}) {
  const lines = useMemo(() => code.split("\n"), [code]);
  const tokenize = language === "css" ? tokenizeCssLine : tokenizeTsLine;

  return (
    <div className={styles.codeBody}>
      {lines.map((line, index) => (
        <div key={index} className={styles.codeLine}>
          <span className={styles.lineNumber}>{index + 1}</span>
          <span className={styles.lineContent}>{renderTokens(tokenize(line))}</span>
        </div>
      ))}
    </div>
  );
}

function RenderPreview({
  scene,
  hoverSimulated,
  isPending,
}: {
  scene: IntroScene;
  hoverSimulated: boolean;
  isPending: boolean;
}) {
  const [clicks, setClicks] = useState(0);

  if (isPending) {
    return (
      <div className={styles.renderStage}>
        <div className={styles.renderCenter}>
          <div className={styles.previewCardWrap}>
            <div
              style={{
                padding: "20px",
                borderRadius: "12px",
                backgroundColor: "#171717",
                border: "1px solid #262626",
                color: "#f3f4f6",
                fontFamily: "system-ui, -apple-system, sans-serif",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "#9ca3af",
                }}
              >
                VaporCSS · {scene.featureTag}
              </span>
              <h3 className={styles.previewTitle}>Zero-Runtime CSS-in-JS</h3>
              <p className={styles.previewDesc}>
                Typed style objects compile into atomic CSS at build time.
              </p>
              <button
                type="button"
                style={{
                  marginTop: "14px",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  backgroundColor: "#262626",
                  color: "#e5e7eb",
                  fontWeight: 600,
                  fontSize: "13px",
                  border: "1px solid #404040",
                  cursor: "pointer",
                }}
                onClick={() => setClicks((prev) => prev + 1)}
              >
                {clicks > 0 ? `Clicked ${clicks}×` : "Get Started"}
              </button>
            </div>
          </div>
        </div>
        <div className={styles.renderFooter}>
          <span className={styles.runtimePill}>0 B style runtime</span>
          <span>0 atomic rules in vapor.css</span>
        </div>
      </div>
    );
  }

  const cardClassName = scene.hasThemedOverride && scene.classMap.themed
    ? `${scene.classMap.card} ${scene.classMap.themed}`
    : scene.classMap.card;

  const buttonClassName = hoverSimulated
    ? `${scene.classMap.button} ${styles.buttonSimulatedHover}`
    : scene.classMap.button;

  return (
    <div className={styles.renderStage}>
      <style>{scene.cssOutput}</style>
      <div className={styles.renderCenter}>
        <div className={styles.previewCardWrap}>
          <div className={cardClassName}>
            <span className={scene.classMap.badge}>
              {scene.hasPulseDot && scene.classMap.dot ? (
                <span className={scene.classMap.dot} />
              ) : null}
              <span>VaporCSS · {scene.featureTag}</span>
            </span>
            <h3 className={styles.previewTitle}>Zero-Runtime CSS-in-JS</h3>
            <p className={styles.previewDesc}>
              Typed style objects compile into atomic CSS at build time.
            </p>
            <button
              type="button"
              className={buttonClassName}
              onClick={() => setClicks((prev) => prev + 1)}
            >
              {clicks > 0 ? `Clicked ${clicks}×` : "Get Started"}
            </button>
          </div>
        </div>
      </div>
      <div className={styles.renderFooter}>
        <span className={styles.runtimePill}>0 B style runtime</span>
        <span>{scene.ruleCount} atomic rules in vapor.css</span>
      </div>
    </div>
  );
}

export function IntroDemo() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [rightTab, setRightTab] = useState<RightPaneTab>("render");
  const [isPlaying, setIsPlaying] = useState(true);
  const [typedChars, setTypedChars] = useState(0);
  const [hoverSimulated, setHoverSimulated] = useState(false);

  const currentScene = INTRO_SCENES[sceneIndex];
  const totalHighlightedChars = useMemo(
    () => getHighlightedCharTotal(currentScene.sourceLines),
    [currentScene]
  );

  const isTypingDone = typedChars >= totalHighlightedChars;
  const isPendingFirstStep = sceneIndex === 0 && !isTypingDone;

  const pendingScene: IntroScene = useMemo(
    () => ({
      ...INTRO_SCENES[0],
      jsOutput: "// Compiling...",
      cssOutput: "/* Waiting for build... */",
      ruleCount: 0,
    }),
    []
  );

  const activeOutputScene = isTypingDone
    ? currentScene
    : isPendingFirstStep
      ? pendingScene
      : INTRO_SCENES[sceneIndex - 1];

  useEffect(() => {
    if (typeof window === "undefined") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) {
      setIsPlaying(false);
      setTypedChars(totalHighlightedChars);
    }
  }, [totalHighlightedChars]);

  useEffect(() => {
    if (!isPlaying) return;

    if (!isTypingDone) {
      const timer = window.setTimeout(() => {
        setTypedChars((prev) =>
          Math.min(prev + CHARS_PER_TICK, totalHighlightedChars)
        );
      }, TYPING_INTERVAL_MS);
      return () => window.clearTimeout(timer);
    }

    const holdTimer = window.setTimeout(() => {
      setHoverSimulated(false);
      setSceneIndex((prev) => (prev + 1) % INTRO_SCENES.length);
      setTypedChars(0);
    }, HOLD_DURATION_MS);

    return () => window.clearTimeout(holdTimer);
  }, [isPlaying, isTypingDone, typedChars, totalHighlightedChars]);

  useEffect(() => {
    if (!isTypingDone || !currentScene.simulateHover) {
      setHoverSimulated(false);
      return;
    }

    const timer = window.setTimeout(() => {
      setHoverSimulated(true);
    }, SIMULATED_HOVER_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [isTypingDone, currentScene.simulateHover]);

  const visibleLines = useMemo(
    () =>
      computeVisibleLines(
        currentScene.sourceLines,
        typedChars,
        isTypingDone
      ),
    [currentScene.sourceLines, typedChars, isTypingDone]
  );

  const handleSelectScene = (index: number) => {
    setSceneIndex(index);
    setHoverSimulated(false);
    if (isPlaying) {
      setTypedChars(0);
    } else {
      setTypedChars(getHighlightedCharTotal(INTRO_SCENES[index].sourceLines));
    }
  };

  const handleTogglePlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (!next) {
        setTypedChars(totalHighlightedChars);
      }
      return next;
    });
  };

  return (
    <section
      className={styles.container}
      aria-label="Interactive VaporCSS compiler demo"
    >
      <div className={styles.topBar}>
        <div className={styles.windowControls}>
          <span className={styles.dots} aria-hidden="true">
            <span className={`${styles.dot} ${styles.dotRed}`} />
            <span className={`${styles.dot} ${styles.dotYellow}`} />
            <span className={`${styles.dot} ${styles.dotGreen}`} />
          </span>
          <span className={styles.fileName}>Card.tsx</span>
        </div>

        <div className={styles.stepBar} role="tablist" aria-label="Demo features">
          {INTRO_SCENES.map((scene, index) => (
            <button
              key={scene.id}
              type="button"
              role="tab"
              aria-selected={index === sceneIndex}
              className={`${styles.stepPill} ${
                index === sceneIndex ? styles.stepPillActive : ""
              }`}
              onClick={() => handleSelectScene(index)}
            >
              <span>{scene.stepNumber}.</span>
              <span>{scene.label}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className={styles.playButton}
          onClick={handleTogglePlay}
          aria-label={isPlaying ? "Pause animation" : "Play animation"}
        >
          {isPlaying ? "❚❚ Pause" : "▶ Play"}
        </button>
      </div>

      <div className={styles.panes}>
        <div className={styles.editorPane}>
          <div className={styles.paneHeader}>
            <span>Editor</span>
            <span className={styles.featureBadge}>{currentScene.featureTag}</span>
          </div>
          <div className={styles.codeBody}>
            {visibleLines.map((line) => (
              <div
                key={line.lineNumber}
                className={`${styles.codeLine} ${
                  line.highlight ? styles.codeLineHighlighted : ""
                }`}
              >
                <span className={styles.lineNumber}>{line.lineNumber}</span>
                <span className={styles.lineContent}>
                  {renderTokens(tokenizeTsLine(line.text))}
                  {line.showCursor ? <span className={styles.cursor} /> : null}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className={styles.rightPane}>
          <div className={styles.paneHeader}>
            <span>
              {rightTab === "render"
                ? "Live Render"
                : rightTab === "js"
                  ? "Card.js"
                  : "vapor.css"}
            </span>
            <div className={styles.tabs} role="tablist" aria-label="Output view">
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "render"}
                className={`${styles.tab} ${
                  rightTab === "render" ? styles.tabActive : ""
                }`}
                onClick={() => setRightTab("render")}
              >
                Render
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "js"}
                className={`${styles.tab} ${
                  rightTab === "js" ? styles.tabActive : ""
                }`}
                onClick={() => setRightTab("js")}
              >
                JS Output
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "css"}
                className={`${styles.tab} ${
                  rightTab === "css" ? styles.tabActive : ""
                }`}
                onClick={() => setRightTab("css")}
              >
                CSS Output
              </button>
            </div>
          </div>

          {rightTab === "render" ? (
            <RenderPreview
              scene={activeOutputScene}
              hoverSimulated={hoverSimulated}
              isPending={isPendingFirstStep}
            />
          ) : rightTab === "js" ? (
            <CodeView code={activeOutputScene.jsOutput} language="ts" />
          ) : (
            <CodeView code={activeOutputScene.cssOutput} language="css" />
          )}
        </div>
      </div>
    </section>
  );
}
