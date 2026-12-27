import React from "react";
import Link from "next/link";
import { IntroDemo } from "../intro-demo";
import { InstallCommand } from "./install-command";
import { SharingDemo } from "./sharing-demo";
import styles from "./landing-page.module.css";

const INSTALL_COMMAND = "npm install --save-dev vaporcss @vaporcss/plugin";

const FEATURES = [
  {
    name: "Styles as objects",
    description:
      "Styles are plain objects, so your editor suggests CSS properties as you type.",
    code: 'defineStyles({ card: { padding: "16px" } })',
    href: "/docs/styles/defining-styles",
  },
  {
    name: "Variants",
    description:
      "Describe sizes, colors and their combinations once, and call the result like a function.",
    code: 'button({ intent: "danger", size: "small" })',
    href: "/docs/styles/variants",
  },
  {
    name: "Themes",
    description:
      "Tokens become CSS variables. One class switches all of them, for example for dark mode.",
    code: "background: theme.colors.surface",
    href: "/docs/themes/defining-themes",
  },
  {
    name: "Runtime values",
    description:
      "For a value that only the running app knows, compile the rule once and set a variable.",
    code: "style={{ [completed]: `${percent}%` }}",
    href: "/docs/themes/using-variables",
  },
  {
    name: "Unused styles removed",
    description:
      "With Vite and Rollup, a style that no code refers to is left out of the final stylesheet.",
    code: "vapor.css",
    href: "/docs/API/plugins#css-dead-code-elimination",
  },
];

const BUNDLERS = [
  { name: "Vite", target: "vite" },
  { name: "Rollup", target: "rollup" },
  { name: "Rolldown", target: "rolldown" },
  { name: "esbuild", target: "esbuild" },
  { name: "Webpack", target: "webpack" },
  { name: "Rspack", target: "rspack" },
  { name: "Babel", target: "babel" },
];

const TUTORIALS = [
  {
    title: "Style your first app",
    outcome: "A styled page, and a look at the CSS it generates",
    href: "/docs/tutorials/first-app",
  },
  {
    title: "Button with variants",
    outcome: "A typed button in two intents and two sizes",
    href: "/docs/tutorials/button-variants",
  },
  {
    title: "Dark mode",
    outcome: "A theme that switches with one class",
    href: "/docs/tutorials/dark-mode",
  },
  {
    title: "Responsive card grid",
    outcome: "Cards that adapt to the screen and to their container",
    href: "/docs/tutorials/responsive-cards",
  },
  {
    title: "Live progress bar",
    outcome: "A compiled style driven by a runtime value",
    href: "/docs/tutorials/progress-bar",
  },
  {
    title: "Loading skeleton",
    outcome: "An animation that respects reduced motion",
    href: "/docs/tutorials/loading-skeleton",
  },
];

export function LandingPage() {
  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <h1 className={styles.headline}>
          <span>Write styles in TypeScript.</span>{" "}
          <span className={styles.evaporating}>Ship only the CSS.</span>
        </h1>
        <p className={styles.lead}>
          VaporCSS turns style objects into one small stylesheet while your app
          builds. No style engine ships to the browser.
        </p>
        <div className={styles.actions}>
          <Link
            className={styles.primaryAction}
            href="/docs/tutorials/first-app"
          >
            Style your first app
          </Link>
          <Link className={styles.secondaryAction} href="/playground">
            Try the playground
          </Link>
        </div>
        <InstallCommand command={INSTALL_COMMAND} />
      </header>

      <section aria-label="Live example">
        <IntroDemo />
      </section>

      <section className={styles.section}>
        <h2>A declaration you repeat ships once</h2>
        <p className={styles.sectionLead}>
          Each declaration becomes one class, and every component that needs it
          uses the same one. Add components and compare the two numbers.
        </p>
        <SharingDemo />
      </section>

      <section className={styles.section}>
        <h2>A few functions cover it</h2>
        <ul className={styles.features}>
          {FEATURES.map(({ name, description, code, href }) => (
            <li key={name}>
              <h3>
                <Link href={href}>{name}</Link>
              </h3>
              <p>{description}</p>
              <code>{code}</code>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${styles.section} ${styles.split}`}>
        <div>
          <h2>Works with the bundler you have</h2>
          <p>
            One package has a plugin for each. The output is plain class names,
            so it works with React, Vue, Svelte, Solid or no framework at all.
          </p>
          <p>
            <Link href="/docs/installation">Installation guide</Link>
          </p>
        </div>
        <dl className={styles.bundlers}>
          {BUNDLERS.map(({ name, target }) => (
            <div key={target}>
              <dt>{name}</dt>
              <dd>
                <code>@vaporcss/plugin/{target}</code>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className={styles.section}>
        <h2>Know the limits first</h2>
        <ul className={styles.limits}>
          <li>
            <strong>Values must be known at build time.</strong> Constants and
            spreads work, function results do not. Use a{" "}
            <Link href="/docs/tutorials/progress-bar">CSS variable</Link> for
            the rest.
          </li>
          <li>
            <strong>The Vite plugin supports Vite 5.</strong> Vite 6, 7 and 8
            follow in the next release.
          </li>
          <li>
            <strong>There is no Next.js plugin yet.</strong>
          </li>
        </ul>
      </section>

      <section className={styles.section}>
        <h2>Learn it by building something</h2>
        <ul className={styles.tutorials}>
          {TUTORIALS.map(({ title, outcome, href }) => (
            <li key={href}>
              <Link href={href}>
                <strong>{title}</strong>
                <span>{outcome}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p>
          Prefer reference pages?{" "}
          <Link href="/docs">Read the documentation</Link>.
        </p>
      </section>
    </main>
  );
}
