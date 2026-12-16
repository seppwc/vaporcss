import React from "react";
import { DocsThemeConfig } from "nextra-theme-docs";
import { Logo } from "./components/logo";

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
    return {
      titleTemplate: "%s - VaporCSS",
    };
  },
  primaryHue: { light: 206, dark: 206 },
  primarySaturation: { light: 70, dark: 100 },
};

export default config;
