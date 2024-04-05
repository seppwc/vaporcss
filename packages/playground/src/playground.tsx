import { defineStyles } from "vaporcss";

const styles = defineStyles({
  container: {
    background: "red",
    color: "white",
  },
  button: {
    background: "indigo",
    color: "white",
  },
});

export function Playground() {
  return (
    <div className={styles.container}>
      <button className={styles.button}>click me</button>
    </div>
  );
}
