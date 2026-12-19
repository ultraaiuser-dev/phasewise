import {
  Gamepad2,
  Dices,
  Zap,
  Star,
  Puzzle,
  Orbit,
  Rocket,
  Ghost,
  Swords,
  Heart,
  Trophy,
  Music2,
} from "lucide-react";
import type { ReactNode } from "react";
import "../styles/crew.css";
export function Crew({ children }: { children: ReactNode }) {
  return (
    <main className="crew">
      <div className="sky" aria-hidden="true">
        {[
          Gamepad2,
          Star,
          Zap,
          Orbit,
          Ghost,
          Music2,
          Dices,
          Rocket,
          Puzzle,
          Heart,
          Trophy,
          Swords,
        ].map((Icon, i) => {
          const [x, y, rot, size] = [
            [13, 21, -24, 81],
            [29, 9, 16, 32],
            [22, 46, 10, 49],
            [8, 66, -12, 68],
            [25, 84, 14, 57],
            [5, 38, -14, 31],
            [82, 23, 19, 77],
            [91, 59, 7, 72],
            [76, 82, -19, 55],
            [72, 10, 12, 34],
            [95, 37, 18, 41],
            [11, 92, -11, 41],
          ][i];
          return (
            <Icon
              key={i}
              strokeWidth={1.65}
              size={size}
              style={{
                left: x + "%",
                top: y + "%",
                transform: "translate(-50%,-50%) rotate(" + rot + "deg)",
              }}
            />
          );
        })}
      </div>
      {children}
    </main>
  );
}
export function Brand() {
  return (
    <h1 className="crew-brand" aria-label="Playcrew">
      <span>Play</span>crew
      <svg viewBox="0 0 42 42" aria-hidden="true">
        <path
          fill="#ffe455"
          d="M18 0Q20 17 37 18Q20 20 18 36Q15 21 0 18Q15 15 18 0"
        />
        <path
          fill="white"
          d="M36 25L38 31L44 33L38 35L36 41L34 35L28 33L34 31Z"
        />
      </svg>
    </h1>
  );
}
