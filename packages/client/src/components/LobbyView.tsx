import { useState } from "react";
import { useGameStore } from "../stores/gameStore.js";
import { MIN_PLAYERS, MAX_PLAYERS } from "@phasewise/shared";
import {
  Copy,
  Share2,
  Crown,
  UserMinus,
  Play,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Check,
} from "lucide-react";
import { Crew, Brand } from "./Crew.js";
import { Portrait } from "./Portrait.js";

const games = [
  {
    id: "phasewise",
    name: "Phasewise",
    art: new URL("./phasewise.png", import.meta.url).href,
  },
  { id: null, name: "Coming soon" },
  { id: null, name: "Coming soon" },
] as const;

export function LobbyView() {
  const {
    gameState,
    playerId,
    submitAction,
    pendingAction,
    leaveRoom,
    illegalMoveError,
    connected,
  } = useGameStore();
  const [copy, setCopy] = useState("");
  const [cursor, setCursor] = useState(0);
  if (!gameState || gameState.status !== "lobby") return null;
  const { players, settings, roomId } = gameState;
  const host = players.some((p) => p.id === playerId && p.isHost);
  const busy = !!pendingAction || !connected;
  const chosen =
    settings.selectedGame === undefined ? "phasewise" : settings.selectedGame;
  const update = (change: Partial<typeof settings>) => {
    if (host && !busy)
      submitAction({
        type: "UPDATE_SETTINGS",
        settings: { ...settings, ...change },
      });
  };
  const link = window.location.origin + "/r/" + roomId;
  const move = (n: number) =>
    setCursor((i) => (i + n + games.length) % games.length);
  const count = players.filter((p) => !p.isAway).length;
  return (
    <Crew>
      <div className="lobby-body">
        <header>
          <button onClick={leaveRoom}>
            <ArrowLeft /> Leave Lobby
          </button>
          <Brand />
          <strong>Game Lobby</strong>
        </header>
        <div className="lobby-grid">
          <section className="roster">
            <small>Lobby code</small>
            <h2 data-testid="room-code" className="text-4xl">
              {roomId}
            </h2>
            <button
              className="invite-button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopy("Copied!");
                  setTimeout(() => setCopy(""), 2000);
                } catch {
                  setCopy(link);
                }
              }}
            >
              <Copy size={17} />
              {copy === "Copied!" ? copy : "Copy Invite Link"}
            </button>
            {typeof navigator.share === "function" && (
              <button className="invite-button" onClick={async () => {
                try {
                  await navigator.share({title:"Join my Playcrew lobby",url:link});
                } catch (error) {
                  if (!(error instanceof DOMException && error.name==="AbortError")) setCopy(link);
                }
              }}><Share2 size={17}/> Share</button>
            )}
            {copy === link && (
              <input
                aria-label="Invite link"
                readOnly
                value={link}
                onFocus={(e) => e.target.select()}
              />
            )}
            <h3>
              Players{" "}
              <span>
                {players.length} / {MAX_PLAYERS}
              </span>
            </h3>
            {players.map((p) => (
              <div className="crew-player" key={p.id}>
                <Portrait code={p.avatar} />
                <b>{p.name}</b>
                {p.id === playerId && <small>You</small>}
                {p.isAway && <small>Away</small>}
                {p.isHost ? (
                  <Crown
                    aria-label="Host"
                    color="#ffd955"
                    fill="#ffd955"
                    size={19}
                  />
                ) : (
                  host && (
                    <button
                      title={"Remove " + p.name}
                      disabled={busy}
                      onClick={() =>
                        submitAction({
                          type: "REMOVE_AWAY_PLAYER",
                          targetPlayerId: p.id,
                        })
                      }
                    >
                      <UserMinus size={18} />
                    </button>
                  )
                )}
              </div>
            ))}
          </section>
          <section className="games">
            <h2>{host ? "Choose a game" : "Selected game"}</h2>
            <div
              className="peek"
              aria-roledescription="carousel"
              aria-label="Games"
              role="region"
              onKeyDown={(e) => {
                if (host && ["ArrowLeft", "ArrowRight"].includes(e.key))
                  move(e.key === "ArrowLeft" ? -1 : 1);
              }}
            >
              {[-1, 0, 1].map((offset) => {
                const index =
                  ((host ? cursor : 0) + offset + games.length) % games.length;
                const game = games[index];
                const content = game.id ? (
                  <img src={game.art} alt="Phasewise" />
                ) : (
                  <div className="soon">
                    <Gamepad2 size={56} />
                    Coming soon
                  </div>
                );
                const cls = "slide pos" + (offset + 1);
                return host && (offset || game.id) ? (
                  <button
                    key={index}
                    className={cls}
                    aria-label={
                      offset
                        ? "Preview " + game.name
                        : chosen
                          ? "Deselect Phasewise"
                          : "Select Phasewise"
                    }
                    disabled={busy}
                    onClick={() =>
                      offset
                        ? move(offset)
                        : update({ selectedGame: chosen ? null : "phasewise" })
                    }
                  >
                    {content}
                  </button>
                ) : (
                  <div key={index} className={cls} aria-hidden={!!offset}>
                    {content}
                  </div>
                );
              })}
              {host && (
                <>
                  <button
                    className="back"
                    aria-label="Previous game"
                    onClick={() => move(-1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    className="forward"
                    aria-label="Next game"
                    onClick={() => move(1)}
                  >
                    <ChevronRight />
                  </button>
                </>
              )}
            </div>
            <div className="chosen" role="status">
              {chosen ? (
                <>
                  <Check size={18} /> Phasewise selected · 2–6 players
                </>
              ) : (
                "No game selected"
              )}
            </div>
            {host && cursor !== 0 && (
              <button className="return-game" onClick={() => setCursor(0)}>
                Back to Phasewise
              </button>
            )}
            {chosen && (
              <div className="crew-settings">
                <label>
                  <input
                    type="checkbox"
                    disabled={!host || busy}
                    checked={settings.shortGame}
                    onChange={(e) => update({ shortGame: e.target.checked })}
                  />{" "}
                  Short Game (5 Phases)
                </label>
                <label>
                  <input
                    type="checkbox"
                    disabled={!host || busy}
                    checked={!!settings.allowRunWildMove}
                    onChange={(e) =>
                      update({ allowRunWildMove: e.target.checked })
                    }
                  />{" "}
                  Move Wilds in runs
                </label>
                <label>
                  Turn Timer
                  <select
                    disabled={!host || busy}
                    value={settings.turnTimerSeconds}
                    onChange={(e) =>
                      update({
                        turnTimerSeconds: Number(e.target.value) as
                          0 | 30 | 60 | 90,
                      })
                    }
                  >
                    {[0, 30, 60, 90].map((n) => (
                      <option value={n} key={n}>
                        {n ? n + " seconds" : "Off"}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
            {illegalMoveError && <p role="alert">{illegalMoveError}</p>}
            {host ? (
              <button
                className="crew-btn sun"
                disabled={
                  !chosen || busy || count < MIN_PLAYERS || cursor !== 0
                }
                onClick={() => submitAction({ type: "START_GAME" })}
              >
                <Play fill="currentColor" />
                {!chosen
                  ? "Select a game"
                  : count < MIN_PLAYERS
                    ? "Waiting for players"
                    : "Start Game"}
              </button>
            ) : (
              <p>
                {chosen
                  ? "Waiting for the host to start the game…"
                  : "Waiting for the host to choose a game…"}
              </p>
            )}
          </section>
        </div>
      </div>
    </Crew>
  );
}
