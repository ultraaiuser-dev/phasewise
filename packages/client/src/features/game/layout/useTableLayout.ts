import { useEffect, useState } from "react";
import { useGameStore } from "../../../stores/gameStore.js";

export function useTableLayout() {
  const preference = useGameStore((s) => s.layoutPreference);
  const [wide, setWide] = useState(
    () => matchMedia("(min-width: 768px) and (min-height: 600px)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(min-width: 768px) and (min-height: 600px)");
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return preference === "auto" ? (wide ? "table" : "compact") : preference;
}
