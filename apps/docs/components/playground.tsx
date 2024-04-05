"use client";

import { useState } from "react";

export default function Playground() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ height: "100vh", padding: "10px" }}>
      <div>{count}</div>
      <button onClick={() => setCount((prev) => (prev += 1))}>click</button>
    </div>
  );
}
