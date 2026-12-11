import { useEffect, useRef, useState } from "react";
import { fighterName, type Fighter } from "../shared/game";

type Props = {
  fighter: Fighter;
  onPlay: (mode: "practice" | "friends") => void;
  onControls: () => void;
  onProfile: () => void;
  onHistory: () => void;
  sound: boolean;
  onSound: () => void;
  botSpeed: number;
  onBotSpeed: (value: number) => void;
  blocked: boolean;
};

export default function TitleMenu(props: Props) {
  const [selected, setSelected] = useState(1);
  const [options, setOptions] = useState(false);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const items = [
    {
      label: "Play online",
      description: "Create a private arena or join a friend’s challenge.",
      action: () => props.onPlay("friends"),
    },
    {
      label: "Versus computer",
      description:
        "Pick your fighter, choose the computer’s speed, and enter the arena.",
      action: () => props.onPlay("practice"),
    },
    {
      label: "Controls",
      description:
        "Learn the keys, build your combos, and land the finishing blow.",
      action: props.onControls,
    },
    {
      label: "Options",
      description: "Set your sound and preferred computer typing speed.",
      action: () => setOptions((value) => !value),
    },
    {
      label: "Player profile",
      description: "Choose the name your opponent sees. Saved on this device.",
      action: props.onProfile,
    },
    {
      label: "Battle log",
      description:
        "Look back at your recent fights, accuracy, and typing speed.",
      action: props.onHistory,
    },
    {
      label: "Back to games",
      description: "Return to the minigames homepage.",
      action: () => {
        location.href = "/";
      },
    },
  ];
  useEffect(() => {
    const navigate = (event: KeyboardEvent) => {
      if (
        props.blocked ||
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement
      )
        return;
      const direction = ["ArrowDown", "s", "S"].includes(event.key)
        ? 1
        : ["ArrowUp", "w", "W"].includes(event.key)
          ? -1
          : 0;
      if (direction) {
        event.preventDefault();
        const next =
          (selected + direction + buttons.current.length) %
          buttons.current.length;
        setSelected(next);
        if (next !== 3) setOptions(false);
        buttons.current[next]?.focus();
      } else if (event.key === "Escape") {
        event.preventDefault();
        if (options) setOptions(false);
        else location.href = "/";
      } else if (
        event.key === "Enter" &&
        !buttons.current.includes(
          document.activeElement as HTMLButtonElement,
        ) &&
        !(event.target instanceof HTMLButtonElement)
      ) {
        event.preventDefault();
        buttons.current[selected]?.click();
      }
    };
    window.addEventListener("keydown", navigate);
    return () => window.removeEventListener("keydown", navigate);
  }, [selected, options, props.blocked]);

  return (
    <section
      className="fighter-title"
      aria-label="Type Fighter main menu"
      inert={props.blocked}
      aria-hidden={props.blocked ? true : undefined}
    >
      <svg
        className="title-scenery"
        viewBox="0 0 960 540"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        shapeRendering="crispEdges"
      >
        <defs>
          <linearGradient id="title-sky" x2="0" y2="1">
            <stop stopColor="#12335d" />
            <stop offset="1" stopColor="#555077" />
          </linearGradient>
          <pattern
            id="title-windows"
            width="28"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <rect
              x="10"
              y="8"
              width="7"
              height="12"
              fill="#d5b57e"
              opacity=".35"
            />
          </pattern>
          <pattern
            id="title-floor"
            width="100"
            height="22"
            patternUnits="userSpaceOnUse"
          >
            <path d="M0 21h100M50 0v21" stroke="#b17c62" opacity=".22" />
          </pattern>
        </defs>
        <rect width="960" height="540" fill="url(#title-sky)" />
        <circle cx="740" cy="110" r="65" fill="#ebd6a0" />
        <circle cx="763" cy="89" r="59" fill="#173960" />
        <path
          d="M0 115h90v-12h80v20h54v12H0ZM315 58h46V46h80v12h70v14H315ZM810 200h80v-12h70v25H810Z"
          fill="#c0b9c1"
          opacity=".18"
        />
        {[0, 135, 270, 415, 550, 710, 845].map((x, i) => (
          <g key={x}>
            <rect
              x={x}
              y={180 + (i % 3) * 37}
              width="115"
              height="300"
              fill={i % 2 ? "#25374d" : "#283e59"}
            />
            <rect
              x={x}
              y={180 + (i % 3) * 37}
              width="115"
              height="300"
              fill="url(#title-windows)"
            />
            <path
              d={`M${x - 10} ${180 + (i % 3) * 37}h135l-17-15H${x + 8}Z`}
              fill="#161d35"
            />
          </g>
        ))}
        <path
          d="M570 470V225h170v245M560 225h190l-25-20H585ZM590 205v-45h130v45M580 160h150l-25-20H605ZM620 140V95h70v45M610 95h90l-23-17h-44Z"
          fill="#775c61"
          stroke="#1c243c"
          strokeWidth="6"
        />
        <path d="M600 250h112v220H600Z" fill="url(#title-windows)" />
        <path d="M0 425h960v115H0Z" fill="#563e46" />
        <path d="M0 425h960v115H0Z" fill="url(#title-floor)" />
        <path
          d="M0 424h960M0 439h960M0 509h960"
          stroke="#ad8065"
          strokeWidth="5"
        />
        <path
          d="M0 401h960M30 385v40M120 385v40M210 385v40M300 385v40M390 385v40M480 385v40M570 385v40M660 385v40M750 385v40M840 385v40M930 385v40"
          stroke="#17243a"
          strokeWidth="8"
        />
      </svg>
      <div className="title-shade" aria-hidden="true" />
      <div className="title-content">
        <header className="title-heading">
          <p>KEYCLASH</p>
          <h1>TYPE FIGHTER</h1>
          <div className="title-status">PRACTICE & ONLINE FRIEND BATTLES</div>
        </header>
        <nav className="title-choices" aria-label="Game menu">
          {items.map((item, index) => (
            <button
              key={item.label}
              ref={(el) => {
                buttons.current[index] = el;
              }}
              className={index === selected ? "highlighted" : ""}
              onFocus={() => {
                setSelected(index);
                if (index !== 3) setOptions(false);
              }}
              onMouseEnter={() => {
                setSelected(index);
                if (index !== 3) setOptions(false);
              }}
              onClick={item.action}
            >
              <span aria-hidden="true" className="title-cursor">
                »
              </span>
              {item.label}
            </button>
          ))}
        </nav>
        <div className="title-description" aria-live="polite">
          {options ? (
            <div className="title-options">
              <button onClick={props.onSound}>
                Sound: {props.sound ? "On" : "Off"}
              </button>
              <label htmlFor="title-bot-speed">
                Computer speed: {props.botSpeed} WPM
              </label>
              <input
                id="title-bot-speed"
                type="range"
                min="15"
                max="100"
                step="5"
                value={props.botSpeed}
                onChange={(e) => props.onBotSpeed(Number(e.target.value))}
              />
            </div>
          ) : (
            <p>{items[selected].description}</p>
          )}
        </div>
        <footer className="title-keys">
          ↑ / ↓ : SELECT <span>·</span> ENTER : CONFIRM <span>·</span> ESC :
          BACK
        </footer>
      </div>
      <figure
        className="title-character"
        aria-label={fighterName(props.fighter)}
      >
        <img
          src={`/assets/fighters/${props.fighter}-portrait.webp`}
          alt={fighterName(props.fighter)}
          draggable={false}
        />
        <figcaption>{fighterName(props.fighter)}</figcaption>
      </figure>
    </section>
  );
}
