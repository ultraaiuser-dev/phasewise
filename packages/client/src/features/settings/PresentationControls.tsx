import {
  useGameStore,
  AppTheme,
  LayoutPreference,
} from "../../stores/gameStore.js";

export const themes: { value: AppTheme; label: string }[] = [
  { value: "dark", label: "Evening" },
  { value: "light", label: "Daylight" },
  { value: "high-contrast", label: "High contrast" },
  { value: "modern", label: "Modern" },
  { value: "playful", label: "Playful" },
];
export function LayoutSelector() {
  const preference = useGameStore((s) => s.layoutPreference);
  const setPreference = useGameStore((s) => s.setLayoutPreference);
  return (
    <fieldset className="layout-selector">
      <legend>Table layout</legend>
      <div role="group" aria-label="Table layout">
        {(["auto", "table", "compact"] as LayoutPreference[]).map((value) => (
          <button
            type="button"
            key={value}
            aria-pressed={preference === value}
            onClick={() => setPreference(value)}
          >
            {value === "auto"
              ? "Auto"
              : value === "table"
                ? "Table"
                : "Compact"}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
export function ThemeSelector() {
  const theme = useGameStore((s) => s.theme);
  const setTheme = useGameStore((s) => s.setTheme);
  return (
    <label className="theme-selector">
      Theme
      <select
        aria-label="Theme"
        value={theme}
        onChange={(e) => setTheme(e.target.value as AppTheme)}
      >
        {themes.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  );
}
