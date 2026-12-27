import type { CSSProperties } from "react";
import styles from "./evaporating-text.module.css";

/** Heights are in hundredths of an em, measured from the top of the line. */
type Wave = { start: number; end: number; depth: number };

/**
 * One cut that follows a letter's wave, flattened by a factor. A `strength` of 1
 * cuts right through, and lower values let the letter show.
 */
type CutShape = { thickness: number; flatten: number; strength: number };

/** `rise` is the distance from the letter's wave up to the top of the cut. */
type Cut = CutShape & { rise: number };

const LINE_HEIGHT = 120;

const MAIN_CUT: Cut = { rise: 0, thickness: 7.5, flatten: 1, strength: 1 };

/** From the bottom up, each one is thinner, flatter and fainter than the last. */
const UPPER_CUTS: CutShape[] = [
  { thickness: 4.5, flatten: 0.8, strength: 0.65 },
  { thickness: 3.5, flatten: 0.6, strength: 0.45 },
  { thickness: 2.8, flatten: 0.45, strength: 0.3 },
];

/** The space between two cuts grows by the same factor each time. */
const FIRST_GAP = 3.2;
const GAP_GROWTH = 1.65;

const CUTS = UPPER_CUTS.reduce<Cut[]>(
  (cuts, shape, index) => {
    const gap = FIRST_GAP * GAP_GROWTH ** index;
    const rise = cuts[index].rise + gap + shape.thickness;

    return [...cuts, { ...shape, rise }];
  },
  [MAIN_CUT],
);

/** Short letters have room for fewer cuts. The "i" counts as one, to spare its dot. */
const SHORT_LETTERS = "einopy";
const SHORT_LETTER_CUTS = 2;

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

function round(value: number): number {
  return Number(value.toFixed(2));
}

/** The area above a wave, as an SVG path across the width of the letter. */
function areaAbove({ start, end, depth }: Wave): string {
  const middle = (start + end) / 2;
  const slope = (end - start) * 0.12;
  const [left, dip, rise, centre, crest, right] = [
    start,
    start + depth,
    middle + depth - slope,
    middle,
    end - depth,
    end,
  ].map(round);

  return `M0 0V${left}C22 ${dip} 34 ${rise} 50 ${centre}S78 ${crest} 100 ${right}V0Z`;
}

/** The two edges of a cut. With the even-odd rule, they fill the band between. */
function cutBand(wave: Wave, { rise, thickness, flatten }: Cut): string {
  const middle = (wave.start + wave.end) / 2;
  const areaAt = (offset: number): string =>
    areaAbove({
      start: middle + (wave.start - middle) * flatten + offset,
      end: middle + (wave.end - middle) * flatten + offset,
      depth: wave.depth * flatten,
    });

  return areaAt(-rise) + areaAt(thickness - rise);
}

/**
 * Paints the letter around the cuts, then what each cut leaves of the letter.
 * An SVG `<mask>` would be simpler, but Safari gives it jagged edges.
 */
function maskStyle(character: string, wave: Wave): CSSProperties {
  const cuts = SHORT_LETTERS.includes(character)
    ? CUTS.slice(0, SHORT_LETTER_CUTS)
    : CUTS;
  const bands = cuts.map((cut) => cutBand(wave, cut));
  const uncut = `<path d='M0 0H100V${LINE_HEIGHT}H0Z${bands.join("")}'/>`;
  const faded = cuts.map(
    ({ strength }, index) =>
      `<path fill-opacity='${round(1 - strength)}' d='${bands[index]}'/>`,
  );
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 ${LINE_HEIGHT}' preserveAspectRatio='none' fill-rule='evenodd'>${uncut}${faded.join("")}</svg>`;
  const maskImage = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

  return { maskImage, WebkitMaskImage: maskImage };
}

function Letter({ character }: { character: string }) {
  const wave = LETTER_WAVES[character];

  return (
    <span className={styles.letter} style={wave && maskStyle(character, wave)}>
      {character}
    </span>
  );
}

/** Text in the colours of the logo, with waves that fade out up each letter. */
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
