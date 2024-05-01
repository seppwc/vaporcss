// import { Editor } from "@monaco-editor/react";
import { defineStyles } from "vaporcss";

const styles = defineStyles({
  container: {
    background: "pink",
  },
});

function App() {
  return (
    <div className={styles.container}>
      <button>click me</button>
    </div>
  );
}

export default App;
