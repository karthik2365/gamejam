import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { FIGHTERS, type Fighter, type GameEvent } from "../shared/game";
type Frame = {
  x: number;
  y: number;
  width: number;
  height: number;
  originX: number;
  originY: number;
  offsetY: number;
};
type Atlas = Record<Fighter, { sheet: string; frames: Record<string, Frame> }>;
export const arenaBus = new EventTarget();
export function animateAttack(
  side: number,
  event?: GameEvent,
  predicted = false,
) {
  arenaBus.dispatchEvent(
    new CustomEvent("attack", { detail: { side, event, predicted } }),
  );
}

class ArenaScene extends Phaser.Scene {
  fighters: Fighter[] = ["maki", "mikasa"];
  actors: Phaser.GameObjects.Image[] = [];
  atlas!: Atlas;
  bases = [310, 650];
  busy = [false, false];
  poses = ["idle", "idle"];
  unsubscribers: (() => void)[] = [];
  constructor() {
    super("arena");
  }
  preload() {
    this.load.on("progress", (progress: number) =>
      arenaBus.dispatchEvent(
        new CustomEvent("load-progress", { detail: progress }),
      ),
    );
    this.load.json("atlas", "/assets/fighters/frames.json");
    FIGHTERS.forEach((f) =>
      this.load.image(f, `/assets/fighters/${f}-poses.webp`),
    );
  }
  create() {
    this.atlas = this.cache.json.get("atlas") as Atlas;
    for (const f of FIGHTERS)
      for (const [name, frame] of Object.entries(this.atlas[f].frames))
        this.textures
          .get(f)
          .add(name, 0, frame.x, frame.y, frame.width, frame.height);
    this.drawStage();
    this.add.ellipse(310, 410, 165, 22, 0x090913, 0.65);
    this.add.ellipse(650, 410, 165, 22, 0x090913, 0.65);
    this.actors = this.fighters.map((f, i) =>
      this.add
        .image(this.bases[i], 402, f, "idle")
        .setOrigin(this.atlas[f].frames.idle.originX, 1)
        .setScale(0.48)
        .setFlipX(i === 1),
    );
    const onFighters = (e: Event) => {
      this.fighters = (e as CustomEvent).detail;
      this.actors.forEach((_, i) => this.pose(i, "idle"));
    };
    const onAttack = (e: Event) => this.attack((e as CustomEvent).detail);
    const onReset = () =>
      this.actors.forEach((a, i) => {
        this.tweens.killTweensOf(a);
        a.setPosition(this.bases[i], 402).setAlpha(1).clearTint();
        this.busy[i] = false;
        this.pose(i, "idle");
      });
    arenaBus.addEventListener("fighters", onFighters);
    arenaBus.addEventListener("attack", onAttack);
    arenaBus.addEventListener("reset", onReset);
    this.unsubscribers = [
      () => arenaBus.removeEventListener("fighters", onFighters),
      () => arenaBus.removeEventListener("attack", onAttack),
      () => arenaBus.removeEventListener("reset", onReset),
    ];
    const cleanup = () => {
      this.unsubscribers.forEach((f) => f());
      this.unsubscribers = [];
      this.actors = [];
    };
    this.events.once("shutdown", cleanup);
    this.events.once("destroy", cleanup);
    arenaBus.dispatchEvent(new Event("loaded"));
  }
  drawStage() {
    const g = this.add.graphics();
    g.fillGradientStyle(0x17182f, 0x17182f, 0x292342, 0x292342, 1);
    g.fillRect(0, 0, 960, 480);
    g.fillStyle(0xf0bfa8, 0.08);
    g.fillCircle(713, 123, 91);
    g.fillStyle(0xf2d9bd, 0.15);
    g.fillCircle(713, 123, 68);
    g.fillStyle(0xf5d9b9, 0.8);
    g.fillCircle(713, 123, 48);
    g.fillStyle(0x24223e, 1);
    g.fillCircle(732, 106, 45);
    for (let i = 0; i < 65; i++) {
      const x = (i * 173 + 19) % 960,
        y = (i * 67 + 24) % 240;
      g.fillStyle(i % 3 ? 0xb5bedc : 0xf4c795, i % 4 ? 0.35 : 0.65);
      g.fillRect(x, y, i % 7 ? 1 : 2, 2);
    }
    for (let layer = 0; layer < 3; layer++) {
      g.fillStyle([0x23243d, 0x1d2034, 0x171b2b][layer], 1);
      for (let i = 0; i < 18; i++) {
        const x = i * 63 - layer * 20;
        const h = 35 + ((i * 97 + layer * 33) % 130);
        g.fillRect(x, 320 - h, 49 + layer * 8, h + 55);
        if (layer === 2) {
          for (let row = 0; row < 5; row++)
            for (let col = 0; col < 3; col++)
              if ((row + col + i) % 3) {
                g.fillStyle(i % 4 ? 0xffb375 : 0x6a8ea0, 0.18);
                g.fillRect(x + 9 + col * 12, 330 - h + row * 18, 4, 6);
                g.fillStyle(0x171b2b, 1);
              }
        }
      }
    }
    g.fillStyle(0x121724, 1);
    g.fillRect(0, 342, 960, 35);
    g.lineStyle(2, 0x606581, 0.4);
    g.lineBetween(0, 340, 960, 340);
    for (let x = 0; x < 960; x += 80) {
      g.fillStyle(0x151723, 1);
      g.fillRect(x, 315, 7, 60);
      g.lineStyle(2, 0x50556c, 0.4);
      g.lineBetween(x, 326, x + 80, 326);
    }
    g.fillStyle(0x292a38, 1);
    g.fillRect(0, 376, 960, 104);
    g.fillStyle(0x666077, 0.55);
    g.fillRect(0, 376, 960, 4);
    g.fillStyle(0xa39094, 0.18);
    g.fillRect(0, 380, 960, 3);
    g.lineStyle(1, 0x9490a0, 0.12);
    for (let i = 0; i < 8; i++) {
      g.lineBetween(480, 377, i * 180 - 150, 480);
    }
    for (const y of [396, 429, 472]) g.lineBetween(0, y, 960, y);
    g.fillStyle(0x11131d, 1);
    g.fillRect(56, 205, 14, 171);
    g.fillRect(210, 205, 14, 171);
    g.fillRect(42, 202, 196, 13);
    g.fillRect(54, 222, 174, 7);
    g.fillRect(98, 175, 87, 5);
    this.add
      .text(117, 240, "決\n闘", {
        fontFamily: "serif",
        fontSize: "24px",
        color: "#f6b078",
        align: "center",
        lineSpacing: 9,
      })
      .setAlpha(0.65);
    g.fillStyle(0xefb47f, 0.1);
    g.fillEllipse(141, 329, 120, 18);
    const embers = Array.from({ length: 14 }, (_, i) =>
      this.add.rectangle(
        (i * 73) % 960,
        260 + ((i * 31) % 170),
        2,
        2,
        0xffbf82,
        0.35,
      ),
    );
    embers.forEach((p, i) =>
      this.tweens.add({
        targets: p,
        y: p.y - 100,
        x: p.x + 30,
        alpha: 0,
        duration: 3500 + i * 300,
        repeat: -1,
        delay: i * 100,
      }),
    );
    this.add.text(19, 451, "NIGHTFALL ROOFTOP", {
      fontFamily: "monospace",
      fontSize: "12px",
      color: "#a5a0b5",
      letterSpacing: 2,
    });
    this.add
      .text(941, 451, "ARENA / 01", {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#a5a0b5",
      })
      .setOrigin(1, 0);
  }
  pose(side: number, name: string) {
    const a = this.actors[side];
    if (!a?.scene) return;
    const f = this.fighters[side],
      frame = this.atlas[f].frames[name];
    a.setTexture(f, name)
      .setOrigin(frame.originX, frame.originY)
      .setFlipX(side === 1);
    this.poses[side] = name;
  }
  attack({
    side,
    event,
    predicted,
  }: {
    side: number;
    event?: GameEvent;
    predicted: boolean;
  }) {
    if (!this.actors[side]) return;
    const a = this.actors[side],
      dir = side === 0 ? 1 : -1;
    this.tweens.killTweensOf(a);
    this.busy[side] = true;
    a.setY(402).setAlpha(1).clearTint();
    if (predicted) {
      this.pose(side, "windup");
      this.tweens.add({
        targets: a,
        x: this.bases[side] + dir * 18,
        duration: 100,
      });
      this.time.delayedCall(600, () => {
        if (this.poses[side] === "windup") {
          this.pose(side, "idle");
          a.setX(this.bases[side]);
          this.busy[side] = false;
        }
      });
      return;
    }
    this.pose(
      side,
      event?.special
        ? "special"
        : (event?.word?.length ?? 0) > 6
          ? "low"
          : "attack",
    );
    a.setY(event?.special ? 367 : 402);
    this.tweens.add({
      targets: a,
      x: this.bases[side] + dir * 105,
      duration: 90,
      yoyo: true,
      hold: 95,
      onComplete: () => {
        a.setPosition(this.bases[side], 402);
        this.pose(side, "idle");
        this.busy[side] = false;
      },
    });
    const target = this.actors[1 - side];
    target.setTint(0xffaaa0);
    this.tweens.add({
      targets: target,
      x: this.bases[1 - side] + dir * 12,
      duration: 55,
      yoyo: true,
      repeat: 1,
      onComplete: () => {
        target.clearTint();
        if (!this.busy[1 - side]) target.setX(this.bases[1 - side]);
      },
    });
    const x = this.bases[1 - side] - dir * 35,
      y = 285;
    const burst = this.add.graphics();
    burst.lineStyle(
      event?.special ? 5 : 3,
      event?.special ? 0xffe2a1 : 0xffb881,
      1,
    );
    for (let i = 0; i < 10; i++) {
      const angle = (i * Math.PI) / 5;
      burst.lineBetween(
        x + Math.cos(angle) * 12,
        y + Math.sin(angle) * 12,
        x + Math.cos(angle) * 48,
        y + Math.sin(angle) * 48,
      );
    }
    this.tweens.add({
      targets: burst,
      alpha: 0,
      duration: 260,
      onComplete: () => burst.destroy(),
    });
    const label = this.add
      .text(
        x,
        y - 55,
        event?.special ? "LIMIT BREAK" : `−${event?.damage ?? 5}`,
        {
          fontFamily: "monospace",
          fontSize: event?.special ? "22px" : "28px",
          fontStyle: "bold",
          color: "#ffe1b5",
          stroke: "#16121e",
          strokeThickness: 5,
        },
      )
      .setOrigin(0.5);
    this.tweens.add({
      targets: label,
      y: y - 95,
      alpha: 0,
      duration: 650,
      onComplete: () => label.destroy(),
    });
    if (event?.special) this.cameras.main.shake(150, 0.006);
  }
  update(t: number) {
    this.actors.forEach((a, i) => {
      if (!this.busy[i]) a.y = 402 + Math.sin(t / 400 + i) * 2;
    });
  }
}
export default function Arena({
  left,
  right,
  onReady,
}: {
  left: Fighter;
  right: Fighter;
  onReady: (ready: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const selection = useRef([left, right]);
  selection.current = [left, right];
  useEffect(() => {
    if (!ref.current) return;
    onReady(false);
    const progressListener = (e: Event) =>
      setProgress((e as CustomEvent).detail);
    const update = () => {
      setLoaded(true);
      onReady(true);
      arenaBus.dispatchEvent(
        new CustomEvent("fighters", { detail: selection.current }),
      );
    };
    arenaBus.addEventListener("loaded", update);
    arenaBus.addEventListener("load-progress", progressListener);
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: ref.current,
      width: 960,
      height: 480,
      transparent: true,
      pixelArt: true,
      antialias: false,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [ArenaScene],
      audio: { noAudio: true },
      banner: false,
    });
    return () => {
      arenaBus.removeEventListener("loaded", update);
      arenaBus.removeEventListener("load-progress", progressListener);
      game.destroy(true);
    };
  }, []);
  useEffect(() => {
    arenaBus.dispatchEvent(
      new CustomEvent("fighters", { detail: [left, right] }),
    );
  }, [left, right]);
  return (
    <div
      ref={ref}
      className="phaser-arena"
      role="img"
      aria-label={`${left} and ${right} in the Nightfall Rooftop arena`}
    >
      {!loaded && (
        <div className="arena-loading" role="status">
          <strong>PREPARING THE ARENA</strong>
          <span>Loading your fighters · {Math.round(progress * 100)}%</span>
          <div>
            <i style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}
