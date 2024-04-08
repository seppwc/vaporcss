import { defineStyles } from "vaporcss";

const styles = defineStyles({
  container: {
    display: "flex",
    height: "100vh",
    background: "red",
    color: "white",
  },
  window: {
    flex: 1,
    background: "lightslategrey",
  },
});

export function Playground() {
  return (
    <div className={styles.container}>
      <div className={styles.window}>one</div>
      <div className={styles.window}>two</div>
    </div>
  );
}
