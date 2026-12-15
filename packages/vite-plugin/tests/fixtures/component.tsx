/** @jsx h */
import { defineStyles } from "vaporcss";

export const h = (...args: unknown[]) => args;

interface CardProps {
  label: string;
}

const styles = defineStyles({
  container: {
    background: "blue",
    color: "white",
  },
});

export function Card({ label }: CardProps) {
  return <div className={styles.container}>{label}</div>;
}
