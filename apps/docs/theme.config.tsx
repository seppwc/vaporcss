import React from "react";
import { useRouter } from "next/router";
import { DocsThemeConfig, useConfig } from "nextra-theme-docs";
import { Logo } from "./components/logo";

const DEFAULT_DESCRIPTION =
  "VaporCSS is a zero-runtime, type-safe, framework-agnostic CSS-in-JS compiler.";

const config: DocsThemeConfig = {
  logo: <Logo />,
  logoLink: "/",
  project: {
    link: "https://github.com/seppwc/vaporcss",
  },
  chat: {
    icon: null,
  },
  sidebar: {
    autoCollapse: true,
    toggleButton: true,
  },
  docsRepositoryBase: "https://github.com/seppwc/vaporcss/tree/main/apps/docs",
  footer: {
    text: (
      <span>
        MIT {new Date().getFullYear()} ©{" "}
        <a href="https://github.com/seppwc/vaporcss" target="_blank">
          VaporCSS
        </a>
        .
      </span>
    ),
  },
  useNextSeoProps() {
    const { asPath } = useRouter();
    if (asPath === "/" || asPath === "/docs" || asPath === "/docs/") {
      return {
        titleTemplate: "%s",
      };
    }
    return {
      titleTemplate: "%s - VaporCSS",
    };
  },
  head() {
    const { frontMatter } = useConfig();
    const { basePath } = useRouter();
    const description = frontMatter.description || DEFAULT_DESCRIPTION;

    return (
      <>
        <meta name="msapplication-TileColor" content="#4791FF" />
        <meta httpEquiv="Content-Language" content="en" />
        {!frontMatter.description && (
          <meta name="description" content={description} />
        )}
        <meta name="twitter:card" content="summary" />
        <meta property="og:description" content={description} />
        <meta name="apple-mobile-web-app-title" content="VaporCSS" />
        <link
          rel="icon"
          type="image/svg+xml"
          href={`${basePath}/favicon.svg`}
        />
      </>
    );
  },
  primaryHue: { light: 206, dark: 206 },
  primarySaturation: { light: 70, dark: 100 },
};

export default config;
