import Editor, { useMonaco } from "@monaco-editor/react";
import React from "react";
import { defineStyles } from "vaporcss";
import babel from "@babel/standalone";
import VaporPlugin from "@vaporcss/babel-plugin";
import { LiveProvider, LivePreview } from "react-live";

const styles = defineStyles({
  container: {
    display: "flex",
    height: "100vh",
    background: "red",
    color: "white",
  },
  window: {
    flexDirection: "column",
    flex: 1,
    display: "flex",
    background: "lightslategrey",
  },
  output: {
    display: "flex",
    flex: 1,
  },
});

const defaultScript = `
import { render } from 'react'
import { defineStyles } from "vaporcss";

const styles = defineStyles({
  container: {
    background: "red",
    color: "white",
  },
  button: {
    background: "indigo",
    color: "white",
  },
});



`;

export function Playground() {
  const [code, setCode] = React.useState(defaultScript);

  const [output, setOutput] = React.useState({ js: "", css: "" });

  React.useEffect(() => {
    try {
      const out = babel.transform(code, {
        filename: "playground.js",
        plugins: [[VaporPlugin, {}], ["@babel/plugin-syntax-jsx"]],
      });
      setOutput({
        js: out?.code ?? "",
        css: (
          (out?.metadata as any)?.vaporcss?.rules as Array<[string, string]>
        )
          .map((r) => r[1])
          .flat()
          .join("\n"),
      });
    } catch (e) {
      console.log(e);
    }
  }, [code]);

  return (
    <div className={styles.container}>
      <div className={styles.window}>
        <Editor
          defaultLanguage="javascript"
          defaultValue={defaultScript}
          theme="vs-dark"
          onChange={(v) => setCode(v ?? "")}
        />
      </div>
      <div className={styles.window}>
        <div className={styles.output}>
          <LiveProvider code={code}>
            <LivePreview />
          </LiveProvider>
        </div>
        <div className={styles.output}>
          <Editor
            height={"100%"}
            defaultLanguage="typescript"
            value={output.js}
            theme="vs-dark"
            options={{
              readOnly: true,
              minimap: { enabled: false },
              overviewRulerBorder: false,
            }}
          />

          <Editor
            height={"100%"}
            defaultLanguage="css"
            value={output.css}
            theme="vs-dark"
            options={{
              readOnly: true,
              minimap: { enabled: false },
              overviewRulerBorder: false,
            }}
          />
        </div>
      </div>
    </div>
  );
}
