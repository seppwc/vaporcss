import { describe, it, expect } from "vitest";
import { transformVaporModule } from "../bundler";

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
