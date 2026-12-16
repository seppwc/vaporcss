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
      <title>VaporCSS - A Fully Typesafe CSS-in-JS solution that compiles away</title>
      <meta
        name="description"
        content="VaporCSS - a zero-runtime, type-safe, framework-agnostic CSS-in-JS compiler."
      />
      <meta property="og:title" content="VaporCSS" />
      <meta
        property="og:description"
        content="VaporCSS - a zero-runtime, type-safe, framework-agnostic CSS-in-JS compiler."
      />
      <meta name="twitter:card" content="summary" />
      <meta name="apple-mobile-web-app-title" content="VaporCSS" />
      <link
        rel="icon"
        type="image/svg+xml"
        href={`${router.basePath}/favicon.svg`}
      />
      <meta httpEquiv="refresh" content={`0;url=${router.basePath}/docs`} />
    </Head>
  );
}
