import { useEffect } from "react";
import { useRouter } from "next/router";
import Head from "next/head";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    void router.replace("/docs");
  }, [router]);

  return (
    <Head>
      <title>VaporCSS - Zero-Runtime, Type-Safe CSS-in-JS</title>
      <meta
        name="description"
        content="VaporCSS is a zero-runtime, type-safe, framework-agnostic CSS-in-JS compiler."
      />
      <meta property="og:title" content="VaporCSS" />
      <meta
        property="og:description"
        content="VaporCSS is a zero-runtime, type-safe, framework-agnostic CSS-in-JS compiler."
      />
      <meta name="twitter:card" content="summary" />
      <meta name="apple-mobile-web-app-title" content="VaporCSS" />
      <link
        rel="icon"
        type="image/svg+xml"
        href={`${router.basePath}/favicon.svg`}
      />
      <meta httpEquiv="refresh" content="0;url=docs" />
    </Head>
  );
}
