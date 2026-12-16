import * as Babel from "@babel/standalone";
import * as React from "react";
import * as Vue from "vue/dist/vue.esm-bundler.js";
import type { PlaygroundFramework } from "./templates";
import { createVaporRuntime } from "./vapor-runtime";

export interface CompiledPlaygroundResult {
  framework: PlaygroundFramework;
  css: string;
  ruleCount: number;
  reactComponent?: React.ComponentType;
  vueComponent?: Vue.Component;
  vanillaRender?: (root: HTMLElement) => void;
  error?: string;
}

function executeCommonJs(
  code: string,
  requireMap: Record<string, unknown>
): Record<string, unknown> {
  const moduleObj: { exports: Record<string, unknown> } = { exports: {} };
  const sandboxRequire = (id: string): unknown => {
    if (id in requireMap) {
      return requireMap[id];
    }
    throw new Error(`Module "${id}" is not available in the playground.`);
  };

  const fn = new Function("require", "exports", "module", "React", code);
  fn(sandboxRequire, moduleObj.exports, moduleObj, React);
  return moduleObj.exports;
}

function transformTypeScript(code: string, isTSX: boolean): string {
  const result = Babel.transform(code, {
    filename: isTSX ? "App.tsx" : "index.ts",
    presets: [
      ...(isTSX ? [["react", { runtime: "classic" }]] : []),
      ["typescript", { isTSX, allExtensions: true }],
    ],
    plugins: ["transform-modules-commonjs"],
  });

  if (!result.code) {
    throw new Error("Babel failed to emit compiled code.");
  }

  return result.code;
}

function compileReact(code: string): CompiledPlaygroundResult {
  const runtime = createVaporRuntime();
  const compiledJs = transformTypeScript(code, true);
  const exportsObj = executeCommonJs(compiledJs, {
    react: React,
    vaporcss: runtime.vaporModule,
  });

  const candidate =
    exportsObj.default ??
    exportsObj.App ??
    Object.values(exportsObj).find((value) => typeof value === "function");

  if (typeof candidate !== "function") {
    throw new Error(
      "React playground must export a default component (e.g. `export default function App()`)."
    );
  }

  return {
    framework: "react",
    css: runtime.getCss(),
    ruleCount: runtime.getRuleCount(),
    reactComponent: candidate as React.ComponentType,
  };
}

interface ParsedSfc {
  template: string;
  script: string;
  isSetup: boolean;
}

function parseVueSfc(source: string): ParsedSfc {
  const templateMatch = source.match(/<template[^>]*>([\s\S]*?)<\/template>/i);
  const scriptSetupMatch = source.match(
    /<script\s+[^>]*setup[^>]*>([\s\S]*?)<\/script>/i
  );
  const scriptMatch = source.match(/<script(?![^>]*setup)[^>]*>([\s\S]*?)<\/script>/i);

  return {
    template: templateMatch ? templateMatch[1].trim() : "",
    script: scriptSetupMatch
      ? scriptSetupMatch[1].trim()
      : scriptMatch
        ? scriptMatch[1].trim()
        : "",
    isSetup: Boolean(scriptSetupMatch),
  };
}

function extractTopLevelBindings(scriptCode: string): {
  imports: string;
  body: string;
  bindings: string[];
} {
  const importLines: string[] = [];
  const bodyLines: string[] = [];
  const bindings = new Set<string>();

  for (const line of scriptCode.split("\n")) {
    if (/^\s*import\s+/.test(line)) {
      importLines.push(line);
      continue;
    }

    bodyLines.push(line);

    const declMatch = line.match(
      /^\s*(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/
    );
    if (declMatch) {
      bindings.add(declMatch[1]);
    }
  }

  return {
    imports: importLines.join("\n"),
    body: bodyLines.join("\n"),
    bindings: Array.from(bindings),
  };
}

function compileVue(code: string): CompiledPlaygroundResult {
  const runtime = createVaporRuntime();
  const sfc = parseVueSfc(code);

  let componentOptions: Record<string, unknown> = {};

  if (sfc.script) {
    if (sfc.isSetup) {
      const { imports, body, bindings } = extractTopLevelBindings(sfc.script);
      const wrappedScript = `${imports}
export default {
  setup() {
    ${body}
    return { ${bindings.join(", ")} };
  }
};`;
      const compiledJs = transformTypeScript(wrappedScript, false);
      const scriptExports = executeCommonJs(compiledJs, {
        vue: Vue,
        vaporcss: runtime.vaporModule,
      });
      componentOptions =
        (scriptExports.default as Record<string, unknown>) ?? {};

      if (typeof componentOptions.setup === "function") {
        (componentOptions.setup as () => unknown)();
      }
    } else {
      const compiledJs = transformTypeScript(sfc.script, false);
      const scriptExports = executeCommonJs(compiledJs, {
        vue: Vue,
        vaporcss: runtime.vaporModule,
      });
      componentOptions =
        (scriptExports.default as Record<string, unknown>) ?? {};
    }
  }

  if (sfc.template) {
    const render = Vue.compile(sfc.template);
    componentOptions = {
      ...componentOptions,
      render,
    };
  }

  return {
    framework: "vue",
    css: runtime.getCss(),
    ruleCount: runtime.getRuleCount(),
    vueComponent: componentOptions as Vue.Component,
  };
}

function compileVanillaTs(code: string): CompiledPlaygroundResult {
  const runtime = createVaporRuntime();
  const compiledJs = transformTypeScript(code, false);
  const exportsObj = executeCommonJs(compiledJs, {
    vaporcss: runtime.vaporModule,
  });

  const candidate =
    exportsObj.render ??
    exportsObj.default ??
    Object.values(exportsObj).find((value) => typeof value === "function");

  if (typeof candidate !== "function") {
    throw new Error(
      "JS / TS playground must export a `render(root: HTMLElement)` function."
    );
  }

  return {
    framework: "ts",
    css: runtime.getCss(),
    ruleCount: runtime.getRuleCount(),
    vanillaRender: candidate as (root: HTMLElement) => void,
  };
}

export function compilePlaygroundCode(
  framework: PlaygroundFramework,
  code: string
): CompiledPlaygroundResult {
  try {
    switch (framework) {
      case "react":
        return compileReact(code);
      case "vue":
        return compileVue(code);
      case "ts":
        return compileVanillaTs(code);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      framework,
      css: "",
      ruleCount: 0,
      error: message,
    };
  }
}
