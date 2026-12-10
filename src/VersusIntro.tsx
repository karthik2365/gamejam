import type { Fighter } from "../shared/game";
import { fighterName } from "../shared/game";

const GLYPHS = [
  ["1100011", "1100011", "1100011", "1100011", "0110110", "0110110", "0011100"],
  ["0111111", "1100000", "1100000", "0111110", "0000011", "0000011", "1111110"],
];
const VS_PATH = GLYPHS.flatMap((glyph, letter) =>
  glyph.flatMap((row, y) =>
    [...row].flatMap((pixel, x) =>
      pixel === "1" ? [`M${x * 10 + letter * 85},${y * 10}h10v10h-10z`] : [],
    ),
  ),
).join("");

export default function VersusIntro({
  left,
  right,
  leftTitle,
  rightTitle,
  countdown,
}: {
  left: Fighter;
  right: Fighter;
  leftTitle: string;
  rightTitle: string;
  countdown: number;
}) {
  return (
    <section
      className="versus-screen"
      role="status"
      aria-label={`${fighterName(left)} versus ${fighterName(right)}. Nightfall Rooftop. Match starting.`}
    >
      <div className="versus-side versus-left">
        <img
          className="versus-portrait"
          src={`/assets/fighters/${left}-portrait.webp`}
          alt=""
          draggable={false}
        />
      </div>
      <div className="versus-side versus-right">
        <img
          className="versus-portrait"
          src={`/assets/fighters/${right}-portrait.webp`}
          alt=""
          draggable={false}
        />
      </div>
      <div className="versus-divider" aria-hidden="true" />
      <p className="versus-stage">NIGHTFALL ROOFTOP</p>
      <div className="versus-center" aria-hidden="true">
        <svg viewBox="-10 -10 175 90" className="versus-mark">
          <defs>
            <linearGradient id="versus-ink" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0.42" stopColor="#fffaf0" />
              <stop offset="0.43" stopColor="#ff714b" />
              <stop offset="1" stopColor="#ef4c37" />
            </linearGradient>
          </defs>
          <path d={VS_PATH} fill="url(#versus-ink)" />
        </svg>
        <span className="versus-count" key={countdown}>
          {countdown}
        </span>
      </div>
      <div className="versus-name versus-name-left">
        <strong>{fighterName(left)}</strong>
        <span>{leftTitle}</span>
      </div>
      <div className="versus-name versus-name-right">
        <strong>{fighterName(right)}</strong>
        <span>{rightTitle}</span>
      </div>
    </section>
  );
}
