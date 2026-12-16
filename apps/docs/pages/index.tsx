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
      <meta httpEquiv="refresh" content="0;url=docs" />
    </Head>
  );
}
