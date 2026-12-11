import { useState } from "react";

const games = [
  {
    name: "Tile Type",
    description: "Type the falling tiles before they reach the bottom.",
    players: "1",
    modes: "Solo",
    icon: "keyboard",
  },
  {
    name: "Tug of Type",
    description: "Out-type your rival to pull the rope to your side.",
    players: "2",
    modes: "Bot · 2P",
    icon: "players",
  },
  {
    name: "Type Shooter",
    description: "Type words to fire and blast what comes at you.",
    players: "1–2",
    modes: "Solo · 2P",
    icon: "target",
  },
  {
    name: "Type Fighter",
    description: "Land hits by typing faster than your opponent.",
    players: "1–2",
    modes: "Solo · 2P",
    icon: "swords",
  },
];

function GameIcon({ kind }: { kind: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {kind === "keyboard" ? (
        <>
          <rect x="7" y="15" width="50" height="35" rx="4" />
          {[22, 30, 38].flatMap((y) =>
            [16, 24, 32, 40, 48].map((x) => (
              <path key={`${x}-${y}`} d={`M${x} ${y}h1`} />
            )),
          )}
          <path d="M23 44h18" />
        </>
      ) : kind === "players" ? (
        <>
          <circle cx="26" cy="20" r="10" />
          <path d="M6 53v-7c0-14 40-14 40 0v7H6ZM43 10c14 0 14 20 0 20M49 36c9 2 10 9 10 17h-6" />
        </>
      ) : kind === "target" ? (
        <>
          <path d="M32 7a25 25 0 1 0 22 13M32 17a15 15 0 1 0 13 9M32 7v25l8-7" />
          <circle cx="32" cy="32" r="4" />
        </>
      ) : (
        <>
          <path d="m13 6 10 2 29 34-10 10L8 18 6 8l7-2ZM51 6l-10 2L12 42l10 10 34-34 2-10-7-2Z" />
          <path d="m8 39 17 17M39 8l17 17M14 50l-6 8M50 50l8 8M39 39l17 17" />
        </>
      )}
    </svg>
  );
}

export default function GameHome() {
  const [notice, setNotice] = useState("");
  return (
    <main className="games-home">
      <h1 className="sr-only">Typing minigames</h1>
      <div className="games-grid">
        {games.map((game) => {
          const playable = game.name === "Type Fighter";
          const preview = (
            <>
              <GameIcon kind={game.icon} />
              <span>PREVIEW SOON</span>
            </>
          );
          return (
            <article className="game-card" key={game.name}>
              {playable ? (
                <a
                  className="game-preview"
                  href="#/type-fighter"
                  aria-label="Open Type Fighter"
                >
                  {preview}
                </a>
              ) : (
                <div className="game-preview">{preview}</div>
              )}
              <h2>
                {playable ? (
                  <a href="#/type-fighter">{game.name}</a>
                ) : (
                  game.name
                )}
              </h2>
              <p>{game.description}</p>
              <dl className="game-details">
                <div>
                  <dt>PLAYERS</dt>
                  <dd>{game.players}</dd>
                </div>
                <div>
                  <dt>MODES</dt>
                  <dd>{game.modes}</dd>
                </div>
              </dl>
              {playable ? (
                <a
                  className="game-play"
                  href="#/type-fighter"
                  aria-label="Play Type Fighter"
                >
                  <span aria-hidden="true">▷</span> Play
                </a>
              ) : (
                <button
                  className="game-play"
                  onClick={() =>
                    setNotice(
                      `${game.name} is coming soon. Type Fighter is ready to play.`,
                    )
                  }
                  aria-label={`Play ${game.name}`}
                >
                  <span aria-hidden="true">▷</span> Play
                </button>
              )}
            </article>
          );
        })}
      </div>
      {notice && (
        <div className="games-notice" role="status">
          {notice}
          <button
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}
    </main>
  );
}
