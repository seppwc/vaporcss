import { describe, it, expect } from "vitest";
import { compileStyleRules, transformVaporModule } from "../bundler";

describe("transformVaporModule", () => {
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

      expect(result).not.toBeNull();
      expect(result?.rules).toEqual([
        ["vpr-629cc13", ".vpr-629cc13{background:red;}"],
        ["vpr-100c70e3", ".vpr-100c70e3{color:white;}"],
      ]);
      expect(result?.code).toContain("container vpr-629cc13 vpr-100c70e3");
      expect(result?.code).toContain("type StyleMap");
    }
  );

  it("parses TSX syntax for .tsx files including query strings", async () => {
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

    const result = await transformVaporModule(code, "/src/Card.tsx?v=123");

    expect(result).not.toBeNull();
    expect(result?.rules).toEqual([
      ["vpr-2a9e0b7", ".vpr-2a9e0b7{background:indigo;}"],
    ]);
    expect(result?.code).toContain("container vpr-2a9e0b7");
    expect(result?.code).toContain("<div className={styles.container}>");
  });
});

describe("compileStyleRules", () => {
  it("returns empty string when there are no rules", () => {
    expect(compileStyleRules({})).toBe("");
    expect(compileStyleRules({ "a.ts": [] })).toBe("");
  });

  it("orders base rules before selectors, pseudo-classes in LVHA order, and at-rules", () => {
    const css = compileStyleRules({
      "a.ts": [
        ["vpr-media-hover", "@media (min-width: 768px){.vpr-media-hover:hover{color:cyan;}}"],
        ["vpr-active", ".vpr-active:active{color:red;}"],
        ["vpr-supports", "@supports (display: grid){.vpr-supports{display:grid;}}"],
        ["vpr-focus", ".vpr-focus:focus{color:green;}"],
        ["vpr-hover", ".vpr-hover:hover{color:blue;}"],
        ["vpr-disabled", ".vpr-disabled:disabled{opacity:0.5;}"],
      ],
      "b.ts": [
        ["vpr-media-base", "@media (min-width: 768px){.vpr-media-base{color:white;}}"],
        ["vpr-visited", ".vpr-visited:visited{color:purple;}"],
        ["vpr-link", ".vpr-link:link{color:navy;}"],
        ["vpr-child", ".vpr-child div{color:gray;}"],
        ["vpr-before", ".vpr-before::before{content:'';}"],
        ["vpr-base", ".vpr-base{color:black;}"],
        ["vpr-focus-visible", ".vpr-focus-visible:focus-visible{outline:2px solid;}"],
        ["vpr-focus-within", ".vpr-focus-within:focus-within{border-color:blue;}"],
      ],
    });

    expect(css.split("\n")).toEqual([
      ".vpr-base{color:black;}",
      ".vpr-child div{color:gray;}",
      ".vpr-before::before{content:'';}",
      ".vpr-disabled:disabled{opacity:0.5;}",
      ".vpr-link:link{color:navy;}",
      ".vpr-visited:visited{color:purple;}",
      ".vpr-focus-within:focus-within{border-color:blue;}",
      ".vpr-hover:hover{color:blue;}",
      ".vpr-focus:focus{color:green;}",
      ".vpr-focus-visible:focus-visible{outline:2px solid;}",
      ".vpr-active:active{color:red;}",
      "@media (min-width: 768px){.vpr-media-base{color:white;}}",
      "@media (min-width: 768px){.vpr-media-hover:hover{color:cyan;}}",
      "@supports (display: grid){.vpr-supports{display:grid;}}",
    ]);
  });

  it("deduplicates identical hashes and preserves relative order within the same tier", () => {
    const css = compileStyleRules({
      "a.ts": [
        ["vpr-1", ".vpr-1{color:red;}"],
        ["vpr-2", ".vpr-2{color:blue;}"],
      ],
      "b.ts": [
        ["vpr-1", ".vpr-1{color:red;}"],
        ["vpr-3", ".vpr-3{color:green;}"],
      ],
    });

    expect(css.split("\n")).toEqual([
      ".vpr-1{color:red;}",
      ".vpr-2{color:blue;}",
      ".vpr-3{color:green;}",
    ]);
  });

  it("orders transformed rules deterministically across modules", async () => {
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
    expect(lines).toHaveLength(6);
    expect(lines[0]).toMatch(/^\.vpr-[a-z0-9]+\{color:black;\}$/);
    expect(lines[1]).toMatch(/^\.vpr-[a-z0-9]+:hover\{color:blue;\}$/);
    expect(lines[2]).toMatch(/^\.vpr-[a-z0-9]+:focus\{color:green;\}$/);
    expect(lines[3]).toMatch(/^\.vpr-[a-z0-9]+:active\{color:red;\}$/);
    expect(lines[4]).toMatch(/^@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+\{color:white;\}\}$/);
    expect(lines[5]).toMatch(/^@media \(min-width: 768px\)\{\.vpr-[a-z0-9]+:hover\{color:cyan;\}\}$/);
  });
});
