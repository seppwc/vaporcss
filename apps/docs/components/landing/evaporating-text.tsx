import type { CSSProperties } from "react";
import styles from "./evaporating-text.module.css";

/** A wave across one letter, in hundredths of an em from the top of the line. */
type Wave = { start: number; end: number; depth: number };

const LINE_HEIGHT = 120;
const CUT_THICKNESS = 7.5;

/**
 * Each wave is shaped for its letter, but all sit near the same height so that
 * the letters look right together. Cut an "h" higher, on its stem, and it looks
 * like an "n" with a dot. Characters without a wave stay whole.
 */
const LETTER_WAVES: Record<string, Wave> = {
  C: { start: 57, end: 62, depth: 5 },
  S: { start: 53, end: 62, depth: 3 },
  e: { start: 60, end: 60, depth: 3 },
  h: { start: 63, end: 63, depth: 6 },
  i: { start: 62, end: 58, depth: 3 },
  l: { start: 61, end: 57, depth: 3 },
  n: { start: 63, end: 63, depth: 6 },
  o: { start: 60, end: 60, depth: 6 },
  p: { start: 60, end: 60, depth: 6 },
  t: { start: 64, end: 60, depth: 3 },
  y: { start: 57, end: 63, depth: 4 },
};

function waveCurve({ start, end, depth }: Wave): string {
  const middle = (start + end) / 2;
  const slope = (end - start) * 0.12;
  const points = [start + depth, middle + depth - slope, middle, end - depth];
  const [dip, rise, centre, crest] = points.map((y) => Number(y.toFixed(2)));

  return `C22 ${dip} 34 ${rise} 50 ${centre}S78 ${crest} 100 ${end}`;
}

function maskStyle(wave: Wave): CSSProperties {
  const lowerEdge = {
    ...wave,
    start: wave.start + CUT_THICKNESS,
    end: wave.end + CUT_THICKNESS,
  };
  const above = `M0 0V${wave.start}${waveCurve(wave)}V0Z`;
  const below = `M0 ${LINE_HEIGHT}V${lowerEdge.start}${waveCurve(lowerEdge)}V${LINE_HEIGHT}Z`;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 ${LINE_HEIGHT}' preserveAspectRatio='none'><path d='${above}${below}'/></svg>`;
  const maskImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

  return { maskImage, WebkitMaskImage: maskImage };
}

function Letter({ character }: { character: string }) {
  const wave = LETTER_WAVES[character];

  return (
    <span className={styles.letter} style={wave && maskStyle(wave)}>
      {character}
    </span>
  );
}

/** Text in the colours of the logo, with a wave cut through each letter. */
export function EvaporatingText({ text }: { text: string }) {
  return (
    <span className={styles.text}>
      <span className={styles.spoken}>{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, wordIndex) => (
          <span key={wordIndex}>
            {wordIndex > 0 && " "}
            <span className={styles.word}>
              {Array.from(word, (character, index) => (
                <Letter key={index} character={character} />
              ))}
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
