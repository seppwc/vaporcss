import { describe, it, expect } from "vitest";
import {
  compileStyleRules,
  shouldTransformCode,
  transformVaporModule,
} from "../bundler";

describe("shouldTransformCode", () => {
  it.each([
    `import { defineStyles } from "vaporcss";`,
    `import { defineStyles } from 'vaporcss';`,
  ])("returns true when default import source is present: %s", (code) => {
    expect(shouldTransformCode(code)).toBe(true);
  });

  it("returns false when no import source is present", () => {
    expect(shouldTransformCode(`export const x = 1;`)).toBe(false);
  });

  it("supports custom importSources", () => {
    expect(
      shouldTransformCode(`import { defineStyles } from "@acme/css";`, [
        "@acme/css",
      ])
    ).toBe(true);
  });
});

describe("transformVaporModule", () => {
  it("returns null when the module does not import vaporcss", async () => {
    const result = await transformVaporModule(
      `export const x = 1;`,
      "/src/plain.ts"
    );

    expect(result).toBeNull();
  });

  it.each([".ts", ".mts", ".cts"])(
    "parses TypeScript syntax for %s files",
    async (ext) => {
      const code = `
        import { defineStyles } from "vaporcss";

        type StyleMap = Record<string, string>;
        const label = <string>"hello";

        const styles: StyleMap = defineStyles({
          container: {
            background: "red",
            color: "white",
          },
        });

        export { label, styles };
      `;

      const result = await transformVaporModule(code, `/src/styles${ext}`);

      expect(result?.rules).toEqual([
        ["vpr-629cc13", ".vpr-629cc13{background:red;}"],
        ["vpr-100c70e3", ".vpr-100c70e3{color:white;}"],
      ]);
      expect(result?.code).toContain("container vpr-629cc13 vpr-100c70e3");
      expect(result?.code).toContain("type StyleMap");
    }
  );

  it("parses TSX syntax for .tsx files including query strings and hashes", async () => {
    const code = `
      import { defineStyles } from "vaporcss";

      interface Props {
        title: string;
      }

      const styles = defineStyles({
        container: {
          background: "indigo",
        },
      });

      export function Card({ title }: Props) {
        return <div className={styles.container}>{title}</div>;
      }
    `;

    const result = await transformVaporModule(
      code,
      "/src/Card.tsx?v=123#section"
    );

    expect(result?.rules).toEqual([
      ["vpr-2a9e0b7", ".vpr-2a9e0b7{background:indigo;}"],
    ]);
    expect(result?.code).toContain("container vpr-2a9e0b7");
    expect(result?.code).toContain("<div className={styles.container}>");
  });

  it("parses JSX syntax for .jsx files", async () => {
    const code = `
      import { defineStyles } from "vaporcss";
      const styles = defineStyles({ box: { color: "red" } });
      export const Box = () => <div className={styles.box} />;
    `;

    const result = await transformVaporModule(code, "/src/Box.jsx");

    expect(result?.rules).toEqual([["vpr-c3a1782", ".vpr-c3a1782{color:red;}"]]);
    expect(result?.code).toContain("<div className={styles.box} />");
  });
});

describe("compileStyleRules", () => {
  it.each([{}, { "a.ts": [] }])(
    "returns empty string when there are no rules: %j",
    (styleRules) => {
      expect(compileStyleRules(styleRules)).toBe("");
    }
  );

  it("deduplicates and deterministically orders transformed rules across modules", async () => {
    const modA = await transformVaporModule(
      `
        import { defineStyles } from "vaporcss";
        export const a = defineStyles({
          btn: {
            "@media (min-width: 768px)": {
              ":hover": { color: "cyan" },
              color: "white",
            },
            ":active": { color: "red" },
            ":focus": { color: "green" },
          },
        });
      `,
      "/src/a.ts"
    );

    const modB = await transformVaporModule(
      `
        import { defineStyles } from "vaporcss";
        export const b = defineStyles({
          btn: {
            ":hover": { color: "blue" },
            color: "black",
          },
        });
      `,
      "/src/b.ts"
    );

    const css = compileStyleRules({
      "/src/a.ts": modA!.rules,
      "/src/b.ts": modB!.rules,
    });

    const lines = css.split("\n");
    expect(lines).toEqual([
      expect.stringMatching(/^\.vpr-[a-z0-9]+\{color:black;\}$/),
      expect.stringMatching(/^\.vpr-[a-z0-9]+:hover\{color:blue;\}$/),
      expect.stringMatching(/^\.vpr-[a-z0-9]+:focus\{color:green;\}$/),
      expect.stringMatching(/^\.vpr-[a-z0-9]+:active\{color:red;\}$/),
      expect.stringMatching(
        /^@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+\{color:white;\}\}$/
      ),
      expect.stringMatching(
        /^@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+:hover\{color:cyan;\}\}$/
      ),
    ]);
  });
});
