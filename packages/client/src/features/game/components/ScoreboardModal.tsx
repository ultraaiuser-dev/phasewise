import React from "react";
import { useGameStore } from "../../../stores/gameStore.js";
import { X, Trophy, Crown, UserCheck, WifiOff } from "lucide-react";

export const ScoreboardModal: React.FC = () => {
  const { scoreboardOpen, setScoreboardOpen, gameState, playerId } =
    useGameStore();

  if (!scoreboardOpen || !gameState) return null;

  const sortedPlayers = [...gameState.players].sort((a, b) => {
    // Highest phase first, then lowest score
    if (b.phase !== a.phase) return b.phase - a.phase;
    return a.score - b.score;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="scoreboard-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-lg pw-surface border pw-border rounded-2xl shadow-2xl p-6 pw-ink">
        <div className="flex items-center justify-between border-b pw-border pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 id="scoreboard-title" className="text-xl font-bold">
              Scoreboard
            </h2>
          </div>
          <button
            onClick={() => setScoreboardOpen(false)}
            className="p-1.5 rounded-lg pw-muted hover:text-white hover:pw-raised transition"
            aria-label="Close scoreboard"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-hidden rounded-xl border pw-border mb-4">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="pw-raised pw-muted font-mono text-[11px] uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3">Player</th>
                <th className="py-2.5 px-3">Phase</th>
                <th className="py-2.5 px-3 text-right">Total Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--edge)]">
              {sortedPlayers.map((p, idx) => {
                const isMe = p.id === playerId;
                return (
                  <tr
                    key={p.id}
                    className={`transition ${isMe ? "bg-amber-500/10 font-bold" : "hover:pw-raised"}`}
                  >
                    <td className="py-2.5 px-3 flex items-center gap-2">
                      <span className="font-mono text-xs pw-muted">
                        #{idx + 1}
                      </span>
                      <span className="pw-ink">
                        {p.name}{" "}
                        {isMe && (
                          <span className="text-amber-400 text-xs">(You)</span>
                        )}
                      </span>
                      {p.isHost && (
                        <span title="Host">
                          <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        </span>
                      )}
                      {p.isAway && (
                        <span title="Away">
                          <WifiOff className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-bold text-amber-400">
                      Phase {p.phase}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-right text-emerald-400 font-bold">
                      {p.score} pts
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="text-xs pw-muted pw-raised p-3 rounded-xl border pw-border">
          💡 Lowest cumulative score wins when someone completes Phase 10!
        </div>
      </div>
    </div>
  );
};
