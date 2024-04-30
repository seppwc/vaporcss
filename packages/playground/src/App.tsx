// import { Editor } from "@monaco-editor/react";
import { defineStyles } from "vaporcss";

const styles = defineStyles({
  container: {
    background: "red",
    color: "white",
    padding: "10px",
  },
  button: {
    color: "white",
    background: "green",
    padding: "8px 20px",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
  },
});

function App() {
  return (
    <div className={styles.container}>
      <button className={styles.button}>click me</button>
    </div>
  );
}

export default App;
