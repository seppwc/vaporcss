import React, { useMemo, useState } from "react";
import {
  COMPONENT_NAMES,
  reportSharing,
  type ComponentName,
} from "../../lib/landing/shared-declarations";
import styles from "./landing-page.module.css";

const INITIAL_COMPONENTS: readonly ComponentName[] = [
  "Card",
  "Button",
  "Alert",
];

export function SharingDemo() {
  const [selected, setSelected] = useState(INITIAL_COMPONENTS);
  const report = useMemo(() => reportSharing(selected), [selected]);

  function toggle(name: ComponentName) {
    setSelected((current) =>
      COMPONENT_NAMES.filter((candidate) =>
        candidate === name
          ? !current.includes(name)
          : current.includes(candidate),
      ),
    );
  }

  return (
    <div className={styles.sharing}>
      <div
        className={styles.sharingControls}
        role="group"
        aria-label="Components in your app"
      >
        {COMPONENT_NAMES.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={selected.includes(name)}
            className={styles.toggle}
            onClick={() => toggle(name)}
          >
            {name}
          </button>
        ))}
      </div>

      <p className={styles.sharingTotals} aria-live="polite">
        <strong>{report.writtenCount}</strong> declarations written,{" "}
        <strong>{report.ruleCount}</strong> rules shipped
      </p>

      <div className={styles.sharingRows}>
        {report.components.map(({ name, declarations }) => (
          <div key={name} className={styles.sharingRow}>
            <span className={styles.sharingName}>{name}</span>
            <ul className={styles.declarations}>
              {declarations.map(({ className, text, isReused }) => (
                <li
                  key={className}
                  className={isReused ? styles.reused : styles.shipped}
                >
                  {text}
                  {isReused ? (
                    <span className={styles.srOnly}> (reused)</span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <p className={styles.legend}>
        <span className={styles.shipped}>solid</span> adds a rule to the
        stylesheet, <span className={styles.reused}>dashed</span> reuses one
        that is already there.
      </p>
    </div>
  );
}
