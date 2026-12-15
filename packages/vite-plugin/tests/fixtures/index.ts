import { defineStyles } from "vaporcss";

type ButtonVariant = "primary" | "secondary";

const variant: ButtonVariant = "primary";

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

export { variant, styles };
