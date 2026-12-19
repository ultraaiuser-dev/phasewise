import {
  LayoutSelector,
  ThemeSelector,
} from "../features/settings/PresentationControls.js";
import { preferences } from "../stores/preferences.js";
import React, { useState } from "react";
import { useGameStore } from "../stores/gameStore.js";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Users,
  Settings,
  BookOpen,
  Bot,
  Pencil,
  X,
  HelpCircle,
} from "lucide-react";
import { Crew, Brand } from "./Crew.js";
import { Portrait, Cube, features } from "./Portrait.js";
interface LandingPageProps {
  onOpenTutorial: () => void;
  onOpenRules: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenTutorial,
  onOpenRules,
}) => {
  const {
    createOnlineRoom,
    joinOnlineRoom,
    startPracticeGame,
    connecting: socketConnecting,
    roomRequestPending,
    connectionError,
  } = useGameStore();
  const connecting = socketConnecting || roomRequestPending;

  const [playerName, setPlayerName] = useState(
    preferences.get("pw_player_name") || "",
  );
  const [joinCode, setJoinCode] = useState("");
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [showPracticeConfig, setShowPracticeConfig] = useState(false);
  const [practiceBots, setPracticeBots] = useState(2);
  const [practiceShortGame, setPracticeShortGame] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!playerName.trim()) {
      setErrorMsg("Please enter your name.");
      return;
    }
    setErrorMsg(null);
    const res = await createOnlineRoom(playerName.trim());
    if (!res.success) {
      setErrorMsg(res.error || "Failed to create room.");
    }
  };

  const handleJoin = async () => {
    if (!playerName.trim()) {
      setErrorMsg("Please enter your name.");
      return;
    }
    if (!joinCode.trim()) {
      setErrorMsg("Please enter the 5-character room code.");
      return;
    }
    setErrorMsg(null);
    const res = await joinOnlineRoom(joinCode.trim(), playerName.trim());
    if (!res.success) {
      setErrorMsg(res.error || "Failed to join room.");
    }
  };

  const handlePracticeStart = () => {
    const name = playerName.trim() || "You";
    preferences.set("pw_player_name", name);
    startPracticeGame(name, practiceBots, practiceShortGame);
  };

  const { avatar, setAvatar } = useGameStore();
  const [options, setOptions] = useState(false);
  const cycle = (i: number, step: number) =>
    setAvatar(
      [...avatar]
        .map((n, k) => (i === k ? (Number(n) + step + 5) % 5 : n))
        .join(""),
    );
  const randomize = () =>
    setAvatar(
      ((Number.parseInt(avatar, 5) + 1 + Math.floor(Math.random() * 624)) % 625)
        .toString(5)
        .padStart(4, "0"),
    );
  const dialog = showJoinInput || options || showPracticeConfig;
  const close = () => {
    setOptions(false);
    setShowJoinInput(false);
    setShowPracticeConfig(false);
    setErrorMsg(null);
  };
  return (
    <Crew>
      <div className="crew-tools">
        <button
          title="Settings"
          aria-label="Settings"
          onClick={() => setOptions(true)}
        >
          <Settings />
        </button>
      </div>
      <div className="home-body">
        <Brand />
        <section className="maker" aria-label="Customize your character">
          <div className="halo" />
          <Portrait code={avatar} />
          {features.map(([label], i) => (
            <div
              className="picker"
              key={label}
              style={{ top: 17 + i * 21 + "%" }}
            >
              <button
                onClick={() => cycle(i, -1)}
                aria-label={"Previous " + label}
              >
                <ChevronLeft />
              </button>
              <span>{label}</span>
              <button onClick={() => cycle(i, 1)} aria-label={"Next " + label}>
                <ChevronRight />
              </button>
            </div>
          ))}
          <button
            className="shuffle"
            title="Randomize character"
            aria-label="Randomize character"
            onClick={randomize}
          >
            <Cube />
          </button>
        </section>
        <div className="crew-name">
          <input
            id="player-name-input"
            aria-label="Your Name"
            placeholder="Your name"
            maxLength={16}
            value={playerName}
            onChange={(e) => {
              setPlayerName(e.target.value);
              setErrorMsg(null);
            }}
            autoComplete="nickname"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !connecting) void handleCreate();
            }}
          />
          <Pencil size={18} />
        </div>
        {!dialog && (errorMsg || connectionError) && (
          <p className="crew-error" role="alert">
            {errorMsg || connectionError}
          </p>
        )}
        <div className="crew-actions">
          <button
            className="crew-btn"
            disabled={connecting}
            onClick={() => {
              if (!playerName.trim()) {
                document.getElementById("player-name-input")?.focus();
                setErrorMsg("Enter your name to join a lobby.");
                return;
              }
              setErrorMsg(null);
              setShowJoinInput(true);
            }}
          >
            <Users />
            Join Lobby
          </button>
          <button
            className="crew-btn sun"
            onClick={handleCreate}
            disabled={connecting}
          >
            <Plus />
            {connecting ? "Connecting…" : "Create Lobby"}
          </button>
        </div>
        <nav>
          <button onClick={() => setShowPracticeConfig(true)}>
            <Bot />
            Practice vs Bots
          </button>
          <button onClick={onOpenTutorial}>
            <BookOpen />
            How to Play
          </button>
          <button onClick={onOpenRules}>
            <HelpCircle />
            Rules
          </button>
        </nav>
      </div>
      {dialog && (
        <div
          className="crew-shade"
          onKeyDown={(e) => {
            if (e.key === "Escape") close();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <section
            className="crew-box"
            role="dialog"
            aria-modal="true"
            aria-labelledby="crew-title"
          >
            <button aria-label="Close" className="crew-close" onClick={close}>
              <X />
            </button>
            <h2 id="crew-title">
              {showJoinInput
                ? "Join Lobby"
                : options
                  ? "Table settings"
                  : "Practice Phasewise"}
            </h2>
            {showJoinInput ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleJoin();
                }}
              >
                <label>
                  Lobby code
                  <input
                    aria-label="Lobby code"
                    placeholder="5-letter code"
                    maxLength={5}
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    required
                    minLength={5}
                  />
                </label>
                {(errorMsg || connectionError) && (
                  <p role="alert" className="crew-error">
                    {errorMsg || connectionError}
                  </p>
                )}
                <button className="crew-btn sun" disabled={connecting}>
                  {connecting ? "Joining…" : "Join"}
                </button>
              </form>
            ) : options ? (
              <>
                <LayoutSelector />
                <ThemeSelector />
              </>
            ) : (
              <>
                <strong>Number of Bots</strong>
                <div className="bot-count">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      aria-pressed={practiceBots === n}
                      onClick={() => setPracticeBots(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
                <label>
                  <input
                    type="checkbox"
                    checked={practiceShortGame}
                    onChange={(e) => setPracticeShortGame(e.target.checked)}
                  />{" "}
                  Short Game (5 Phases)
                </label>
                <button className="crew-btn sun" onClick={handlePracticeStart}>
                  Start Practice Game
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </Crew>
  );
};
