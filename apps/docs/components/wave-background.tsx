import styles from "./wave-background.module.css";

/**
 * Each path holds two identical halves, so sliding it left by half its width
 * loops without a visible seam.
 */
const WAVES = [
  {
    className: styles.farthest,
    path: "M0 70q300 -80 600 0t600 0t600 0t600 0V320H0Z",
  },
  {
    className: styles.far,
    path: "M0 120q150 50 300 0t300 0t300 0t300 0t300 0t300 0t300 0t300 0V320H0Z",
  },
  {
    className: styles.near,
    path: "M0 165q300 70 600 0t600 0t600 0t600 0V320H0Z",
  },
  {
    className: styles.nearest,
    path: "M0 220q150 -50 300 0t300 0t300 0t300 0t300 0t300 0t300 0t300 0V320H0Z",
  },
];

/** Faint waves behind every page. They stand still when reduced motion is on. */
export function WaveBackground() {
  return (
    <div className={styles.background} aria-hidden="true">
      {WAVES.map(({ className, path }) => (
        <svg
          key={path}
          className={`${styles.wave} ${className}`}
          viewBox="0 0 2400 320"
          preserveAspectRatio="none"
        >
          <path d={path} />
        </svg>
      ))}
    </div>
  );
}
