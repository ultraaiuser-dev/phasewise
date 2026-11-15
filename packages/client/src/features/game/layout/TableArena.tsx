import { ReactNode, useEffect, useState } from "react";
import { useGameStore } from "../../../stores/gameStore.js";
import { ClientGameState, Meld } from "@phasewise/shared";
import { Seat, MeldGroup } from "../components/TablePieces.js";
import { viewerSeats, seatSlots, nextEligiblePlayer } from "./seating.js";

interface Props {
  state: ClientGameState;
  layout: "table" | "compact";
  onHit: (meld: Meld, id?: string) => void;
  canHit: (meld: Meld) => boolean;
  children: ReactNode;
}
export function TableArena({ state, layout, onHit, canHit, children }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const tour = useGameStore((s) => s.tourStep !== null);
  useEffect(() => setExpanded(null), [layout, state.roomId]);
  const seats = viewerSeats(state.players, state.myPlayerId);
  const next = nextEligiblePlayer(state.players, state.currentTurnPlayerId);
  return (
    <div className={`table-arena layout-${layout}`} data-players={seats.length}>
      <p className="turn-order" aria-label="Play order">
        ↻ Clockwise{" "}
        <span>Next: {next?.id === state.myPlayerId ? "You" : next?.name}</span>
      </p>
      <section
        className="table-stations"
        aria-label="Players in clockwise play order"
      >
        {seats.map((player, index) => {
          const melds = state.tableMelds.filter((m) => m.ownerId === player.id);
          return (
            <div
              key={player.id}
              className={`player-station station-${seatSlots[seats.length]?.[index] ?? "north"}`}
              data-seat-order={index}
              data-owner-id={player.id}
            >
              <Seat
                player={player}
                active={state.currentTurnPlayerId === player.id}
                order={index + 1}
                local={player.id === state.myPlayerId}
              />
              {melds.length > 0 && layout === "table" && !tour ? (
                <div className="owner-meld-strip">
                  <div className="owner-meld-list dense-melds">
                    {expanded !== player.id &&
                      melds.map((meld) => (
                        <MeldGroup
                          key={meld.id}
                          meld={meld}
                          owner={
                            player.id === state.myPlayerId ? "You" : player.name
                          }
                          mini
                          onHit={onHit}
                          canHit={canHit(meld)}
                        />
                      ))}
                  </div>
                  <button
                    className="expand-melds"
                    aria-label={`Expand ${player.name}'s melds`}
                    onClick={() => setExpanded(player.id)}
                  >
                    ↗
                  </button>
                </div>
              ) : (
                melds.length > 0 && (
                  <details className="owner-melds" open>
                    <summary>
                      {player.id === state.myPlayerId
                        ? "Your"
                        : `${player.name}’s`}{" "}
                      melds · {melds.length}
                    </summary>
                    <div className="owner-meld-list">
                      {melds.map((meld) => (
                        <MeldGroup
                          key={meld.id}
                          meld={meld}
                          owner={
                            player.id === state.myPlayerId ? "You" : player.name
                          }
                          onHit={onHit}
                          canHit={canHit(meld)}
                        />
                      ))}
                    </div>
                  </details>
                )
              )}
            </div>
          );
        })}
      </section>
      <main className="center-table">
        {children}
        {!state.tableMelds.length && (
          <p className="empty-table">
            Lay down your phase.
            <br />
            <span>Your cards will sit in front of your seat.</span>
          </p>
        )}
      </main>
      {expanded && (
        <div className="dialog-shade">
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Player melds"
            className="panel choice-dialog"
            onKeyDown={(event) => {
              if (event.key === "Escape") setExpanded(null);
            }}
          >
            <header>
              <h2>
                {state.players.find((p) => p.id === expanded)?.name}’s melds
              </h2>
              <button
                aria-label="Close expanded melds"
                onClick={() => setExpanded(null)}
              >
                ×
              </button>
            </header>
            {state.tableMelds
              .filter((m) => m.ownerId === expanded)
              .map((meld) => (
                <MeldGroup
                  key={meld.id}
                  meld={meld}
                  owner={
                    state.players.find((p) => p.id === expanded)?.name ??
                    "Player"
                  }
                  onHit={onHit}
                  canHit={canHit(meld)}
                />
              ))}
          </section>
        </div>
      )}
    </div>
  );
}
