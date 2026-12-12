import { useEffect, useRef, useState, type ReactNode } from "react";
import Phaser from "phaser";
import { AttackCycle, getVisualAttackDefinition } from "../shared/attack-cycle";
import { MALE_ATTACK_PROFILES, attackMotionX, attackMotionY, fighterLean } from "../shared/male-attacks";
import { comboWindow, freshPendingInput, stepMotionDuration } from "../shared/animation-pacing";
import {
  FIGHTERS,
  type Fighter,
  type GameEvent,
  type Phase,
} from "../shared/game";
import {
  ATTACK_MOVES,
  FIGHTER_STYLES,
  MOVES,
  getAttackMove,
  getMoveName,
  getHitReaction,
  type AttackMove,
} from "../shared/moves";
import {
  GROUND_Y,
  FIGHTER_SCALE,
  poseBaseline,
} from "../shared/fighter-geometry";
type AttackVisual = Pick<
  GameEvent,
  "move" | "word" | "special" | "damage" | "combo"
>;
type AttackRequest = {
  side: number;
  event?: AttackVisual;
  predicted: boolean;
  preview: boolean;
};
type Frame = {
  x: number;
  y: number;
  width: number;
  height: number;
  originX: number;
  originY: number;
  offsetY: number;
  scale?: number;
};
type Atlas = Record<
  Fighter,
  {
    sheet: string;
    frames: Record<string, Frame>;
    knockdown: { sheet: string; frame: Frame };
  }
>;
export const arenaBus = new EventTarget();
export function animateAttack(
  side: number,
  event?: AttackVisual,
  predicted = false,
  preview = false,
) {
  arenaBus.dispatchEvent(
    new CustomEvent("attack", { detail: { side, event, predicted, preview } }),
  );
}
export function animateLetter(side: number, combo: number) {
  arenaBus.dispatchEvent(
    new CustomEvent("letter", { detail: { side, combo } }),
  );
}

export function animatePhase(phase: Phase, winnerSide: number | null = null) {
  arenaBus.dispatchEvent(
    new CustomEvent("phase", { detail: { phase, winnerSide } }),
  );
}
export function previewAllMoves() {
  arenaBus.dispatchEvent(new Event("showcase"));
}
export function previewKnockdown() {
  arenaBus.dispatchEvent(new Event("knockdown-preview"));
}

class ArenaScene extends Phaser.Scene {
  fighters: Fighter[];
  actors: Phaser.GameObjects.Image[] = [];
  atlas!: Atlas;
  bases = [310, 650];
  busy = [false, false];
  poses = ["idle", "idle"];
  unsubscribers: (() => void)[] = [];
  private motionTokens = [0, 0];
  private timers: Phaser.Time.TimerEvent[][] = [[], []];
  private motionEnds = [0, 0];
  private shadows: Phaser.GameObjects.Ellipse[] = [];
  private phaseVersion = 0;
  private finished = false;
  private motionKinds = ["idle", "idle"];
  private pendingLetters: (number | null)[] = [null, null];
  private pendingLetterTimes = [0, 0];
  private chainReadyAt = [0, 0];
  private pendingAttacks: AttackRequest[][] = [[], []];
  private attackCycles = [new AttackCycle(), new AttackCycle()];
  private pendingImpacts: (AttackVisual | null)[] = [null, null];
  private contactActive = [false, false];
  constructor(
    private readSelection: () => Fighter[],
    private onLoaded: () => void,
    private onProgress: (progress: number) => void,
  ) {
    super("arena");
    this.fighters = readSelection();
  }
  preload() {
    this.load.on("progress", this.onProgress);
    this.load.json("atlas", "/assets/fighters/frames.json");
    FIGHTERS.forEach((f) => {
      this.load.image(f, `/assets/fighters/${f}-poses.webp`);
      this.load.image(`${f}-knockdown`, `/assets/fighters/${f}-knockdown.webp`);
    });
  }
  create() {
    // Read the latest choices after asynchronous texture loading completes.
    this.fighters = this.readSelection();
    this.atlas = this.cache.json.get("atlas") as Atlas;
    for (const f of FIGHTERS) {
      for (const [name, frame] of Object.entries(this.atlas[f].frames))
        this.textures
          .get(f)
          .add(name, 0, frame.x, frame.y, frame.width, frame.height);
      const frame = this.atlas[f].knockdown.frame;
      this.textures
        .get(`${f}-knockdown`)
        .add("knockdown", 0, frame.x, frame.y, frame.width, frame.height);
    }
    this.drawStage();
    this.shadows = this.bases.map((x) =>
      this.add.ellipse(x, GROUND_Y, 155, 16, 0x090913, 0.65),
    );
    this.actors = this.fighters.map((f, i) =>
      this.add
        .image(this.bases[i], GROUND_Y, f, "idle")
        .setOrigin(
          this.atlas[f].frames.idle.originX,
          this.atlas[f].frames.idle.originY,
        )
        .setScale(FIGHTER_SCALE)
        .setFlipX(i === 1),
    );
    const onAttack = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail.preview) this.phaseVersion++;
      const move = detail.event?.move as AttackMove | undefined;
      // Letters drive the ordered animation cycle. Confirmed hits only resolve
      // impact/reactions, so streak milestones cannot replay or skip a pose.
      if (!detail.preview && !detail.predicted && move && move !== "finisher") {
        if (MALE_ATTACK_PROFILES[this.fighters[detail.side]]) {
          if (this.contactActive[detail.side])
            this.impact(detail.side, move, detail.event, true, false);
          else {
            const previous = this.pendingImpacts[detail.side];
            this.pendingImpacts[detail.side] = {
              ...detail.event,
              damage: (previous?.damage ?? 0) + (detail.event?.damage ?? 0),
            };
          }
        } else this.impact(detail.side, move, detail.event, true, false);
      }
      else this.attack(detail);
    };
    const onLetter = (e: Event) => {
      const { side, combo } = (
        e as CustomEvent<{ side: number; combo: number }>
      ).detail;
      this.letterMotion(side, combo);
    };
    const onShowcase = () => {
      this.resetActors();
      const version = this.phaseVersion;
      ATTACK_MOVES.forEach((move, i) =>
        this.time.delayedCall(i * 1300, () => {
          if (version === this.phaseVersion)
            this.attack({
              side: 0,
              event: { move },
              predicted: false,
              preview: true,
            });
        }),
      );
      this.time.delayedCall(ATTACK_MOVES.length * 1300, () => {
        if (version === this.phaseVersion) this.showKnockdown();
      });
    };
    const onKnockdown = () => {
      this.resetActors();
      this.showKnockdown();
    };
    const onReset = () => this.resetActors();
    const onPhase = (e: Event) => {
      const { phase, winnerSide } = (
        e as CustomEvent<{ phase: Phase; winnerSide: number | null }>
      ).detail;
      if (
        phase === "waiting" ||
        phase === "countdown" ||
        phase === "fighting"
      ) {
        this.resetActors();
      } else {
        const version = this.phaseVersion;
        const wait = Math.min(
          1000,
          Math.max(150, ...this.motionEnds.map((t) => t - this.time.now + 40)),
        );
        this.time.delayedCall(wait, () => {
          if (version === this.phaseVersion) this.finishPose(winnerSide);
        });
      }
    };
    for (const [type, listener] of [
      ["attack", onAttack],
      ["letter", onLetter],
      ["reset", onReset],
      ["phase", onPhase],
      ["showcase", onShowcase],
      ["knockdown-preview", onKnockdown],
    ] as const) {
      arenaBus.addEventListener(type, listener);
      this.unsubscribers.push(() =>
        arenaBus.removeEventListener(type, listener),
      );
    }
    const cleanup = () => {
      this.unsubscribers.forEach((f) => f());
      this.unsubscribers = [];
      this.timers.flat().forEach((t) => t.remove());
      this.actors = [];
    };
    this.events.once("shutdown", cleanup);
    this.events.once("destroy", cleanup);
    this.resetActors();
    this.onLoaded();
  }
  setFighters(next: Fighter[]) {
    if (!next.some((fighter, side) => fighter !== this.fighters[side])) return;
    this.fighters = [...next];
    if (this.actors.length) this.resetActors();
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
      frame =
        name === "knockdown"
          ? this.atlas[f].knockdown.frame
          : this.atlas[f].frames[name];
    a.setTexture(name === "knockdown" ? `${f}-knockdown` : f, name)
      .setOrigin(frame.originX, frame.originY)
      .setScale(FIGHTER_SCALE * (frame.scale ?? 1))
      .setFlipX(side === 1)
      // The existing contact-point origin keeps the lean anchored at the feet.
      .setRotation(fighterLean(f, side, name));
    this.poses[side] = name;
  }
  private cancelMotion(side: number) {
    this.motionTokens[side]++;
    this.contactActive[side] = false;
    this.timers[side].forEach((t) => t.remove());
    this.timers[side] = [];
    const actor = this.actors[side];
    if (actor?.scene) this.tweens.killTweensOf(actor);
    return this.motionTokens[side];
  }
  private later(side: number, delay: number, token: number, fn: () => void) {
    this.timers[side].push(
      this.time.delayedCall(delay, () => {
        if (this.actors[side]?.scene && token === this.motionTokens[side]) fn();
      }),
    );
  }
  private resetActors() {
    this.phaseVersion++;
    this.finished = false;
    this.actors.forEach((actor, i) => {
      this.cancelMotion(i);
      actor
        .setPosition(this.bases[i], GROUND_Y)
        .setScale(FIGHTER_SCALE)
        .setRotation(0)
        .setAlpha(1)
        .clearTint();
      this.pose(i, "idle");
      this.busy[i] = false;
      this.motionKinds[i] = "idle";
      this.motionEnds[i] = 0;
      this.pendingLetters[i] = null;
      this.pendingLetterTimes[i] = 0;
      this.chainReadyAt[i] = 0;
      this.pendingAttacks[i] = [];
      this.attackCycles[i].reset(this.fighters[i]);
      this.pendingImpacts[i] = null;
      this.contactActive[i] = false;
    });
  }
  private baseline(side: number, pose: string) {
    const atlas = this.atlas[this.fighters[side]];
    return poseBaseline(
      (pose === "knockdown" ? atlas.knockdown.frame : atlas.frames[pose])
        .offsetY,
    );
  }
  private showKnockdown() {
    arenaBus.dispatchEvent(
      new CustomEvent("move-started", {
        detail: { side: 0, move: "knockdown", preview: true },
      }),
    );
    this.knockdown(0, -1);
  }
  private continueMotion(side: number) {
    if (this.finished) return;
    const attack = this.pendingAttacks[side].shift();
    if (attack) {
      this.attack(attack);
      return;
    }
    const combo = this.pendingLetters[side];
    this.pendingLetters[side] = null;
    if (combo !== null && freshPendingInput(this.time.now, this.pendingLetterTimes[side]))
      this.letterMotion(side, combo);
  }
  private letterMotion(side: number, combo: number) {
    const actor = this.actors[side];
    if (!actor?.scene || this.finished) return;
    const fighter = this.fighters[side];
    const style = FIGHTER_STYLES[fighter];
    const dir = side === 0 ? 1 : -1;
    if (MALE_ATTACK_PROFILES[fighter]) {
      // Immediate, subtle input acknowledgement; this is not a damage effect.
      const pulse = this.add.graphics().setDepth(2);
      pulse.lineStyle(1, style.color, 0.45);
      pulse.strokeCircle(actor.x + dir * 25, GROUND_Y - 110, 5);
      this.tweens.add({ targets: pulse, alpha: 0, duration: 80,
        onComplete: () => pulse.destroy() });
    }
    if (!MALE_ATTACK_PROFILES[fighter]) {
      const x = actor.x + dir * 64;
      const y = 290 + (combo % 3) * 12;
      const spark = this.add.graphics().setDepth(3);
      spark.lineStyle(3, style.color, 0.8);
      spark.lineBetween(x - dir * 17, y + 15, x + dir * 17, y - 15);
      this.tweens.add({
        targets: spark,
        alpha: 0,
        duration: 145,
        onComplete: () => spark.destroy(),
      });
    }
    // Keep the full silhouette readable even when several letters arrive at once.
    // Coalesce excess letters so animations never build a long delayed backlog.
    if (this.busy[side]) {
      this.pendingLetters[side] = combo;
      this.pendingLetterTimes[side] = this.time.now;
      if (this.motionKinds[side] !== "letter" || this.time.now < this.chainReadyAt[side])
        return;
      // Recovery is cancellable, but wind-up, contact and multi-hit swings are not.
      this.busy[side] = false;
      this.pendingLetters[side] = null;
      if (this.pendingAttacks[side].length) {
        this.pendingLetters[side] = combo;
        this.continueMotion(side);
        return;
      }
    }
    // Advance only when a motion actually starts, not for coalesced letters.
    const token = this.cancelMotion(side);
    const move = this.attackCycles[side].next();
    const definition = getVisualAttackDefinition(move, fighter);
    const effectMove = definition.effectMove;
    this.busy[side] = true;
    this.motionKinds[side] = "letter";
    this.contactActive[side] = false;
    this.motionEnds[side] = this.time.now + definition.steps.at(-1)!.at + 90;
    const window = comboWindow(definition, !!MALE_ATTACK_PROFILES[fighter]);
    this.chainReadyAt[side] = this.time.now + window;
    actor.setAlpha(1).setRotation(0).clearTint();
    arenaBus.dispatchEvent(
      new CustomEvent("move-started", { detail: { side, move, preview: false } }),
    );
    for (const [i, step] of definition.steps.entries()) {
      const apply = () => {
        this.pose(side, step.pose);
        if (!step.impact) this.contactActive[side] = false;
        const y = attackMotionY(fighter, this.baseline(side, step.pose), step.lift);
        if (MALE_ATTACK_PROFILES[fighter] && !step.lift && Math.abs(actor.y - GROUND_Y) < 1)
          actor.setY(y);
        const duration = stepMotionDuration(definition, i, !!MALE_ATTACK_PROFILES[fighter]);
        this.tweens.add({
          targets: actor,
          x: attackMotionX(fighter, this.bases[side], this.actors[1 - side].x,
            dir, step.advance, !!step.impact),
          y,
          duration,
          ease: step.lift ? "Sine.easeOut" : "Quad.easeOut",
        });
        if (step.impact) {
          this.later(side, duration, token, () => {
            this.contactActive[side] = true;
            if (MALE_ATTACK_PROFILES[fighter]) {
              this.maleWeaponTrail(side, effectMove, step.pose);
              const hit = this.pendingImpacts[side];
              this.pendingImpacts[side] = null;
              if (hit) this.impact(side, hit.move ?? "jab", hit, true, false);
            } else {
              this.slash(side, effectMove, this.bases[side] + dir * 175,
                step.pose === "low" ? 355 : step.pose === "special" ? 255 : 325);
              if (effectMove === "launcher") this.afterimage(side, style.color);
            }
          });
        }
        if (i === definition.steps.length - 1) {
          this.later(side, duration, token, () => {
            actor.setPosition(this.bases[side], GROUND_Y);
            this.busy[side] = false;
            this.contactActive[side] = false;
            this.motionKinds[side] = "idle";
            this.continueMotion(side);
          });
        }
      };
      if (step.at === 0) apply();
      else this.later(side, step.at, token, apply);
    }
    this.later(side, window, token, () => {
      const queued = this.pendingLetters[side] !== null;
      if (this.pendingAttacks[side].length ||
        (queued && freshPendingInput(this.time.now, this.pendingLetterTimes[side]))) {
        this.busy[side] = false;
        this.continueMotion(side);
      } else if (queued) this.pendingLetters[side] = null;
    });
  }
  private knockdown(side: number, dir: number) {
    const actor = this.actors[side];
    const token = this.cancelMotion(side);
    this.busy[side] = true;
    this.motionKinds[side] = "knockdown";
    this.motionEnds[side] = this.time.now + 1050;
    this.pose(side, "guard");
    actor.setRotation(0).setAlpha(1);
    this.tweens.add({
      targets: actor,
      x: this.bases[side] + dir * 22,
      y: GROUND_Y - 30,
      duration: 100,
      ease: "Quad.easeOut",
    });
    this.later(side, 100, token, () => {
      this.pose(side, "knockdown");
      this.tweens.add({
        targets: actor,
        x: this.bases[side] + dir * 38,
        y: this.baseline(side, "knockdown"),
        duration: 140,
        ease: "Bounce.easeOut",
      });
      const dust = this.add.ellipse(actor.x, GROUND_Y, 145, 15, 0xd7c3b0, 0.28);
      this.tweens.add({
        targets: dust,
        scaleX: 1.5,
        alpha: 0,
        duration: 260,
        onComplete: () => dust.destroy(),
      });
    });
    this.later(side, 760, token, () => {
      this.pose(side, "low");
      actor.setY(this.baseline(side, "low"));
      this.tweens.add({ targets: actor, x: this.bases[side], duration: 160 });
    });
    this.later(side, 960, token, () => {
      this.pose(side, "idle");
      actor.setPosition(this.bases[side], GROUND_Y);
      this.busy[side] = false;
      this.motionKinds[side] = "idle";
      this.continueMotion(side);
    });
  }
  attack({ side, event, predicted, preview }: AttackRequest) {
    const actor = this.actors[side];
    if (!actor?.scene || this.finished) return;
    if (!preview && !predicted && this.busy[side]) {
      const queue = this.pendingAttacks[side];
      if (queue.length < 3) queue.push({ side, event, predicted, preview });
      else if (event?.move === "finisher")
        queue[queue.length - 1] = { side, event, predicted, preview };
      return;
    }
    const token = this.cancelMotion(side),
      dir = side === 0 ? 1 : -1;
    const move =
      event?.move ?? getAttackMove(event?.combo ?? 1, event?.special ?? false);
    const definition = getVisualAttackDefinition(move, this.fighters[side]);
    this.busy[side] = true;
    this.motionKinds[side] = "attack";
    if (MALE_ATTACK_PROFILES[this.fighters[side]] && move === "finisher")
      this.pendingImpacts[side] = null;
    actor.setAlpha(1).setRotation(0).setScale(FIGHTER_SCALE).clearTint();
    if (predicted) {
      this.pose(side, definition.anticipation);
      this.tweens.add({
        targets: actor,
        x: this.bases[side] - dir * 12,
        y: this.baseline(side, definition.anticipation),
        duration: 85,
      });
      this.later(side, 650, token, () => {
        this.pose(side, "guard");
        this.tweens.add({
          targets: actor,
          x: this.bases[side],
          y: GROUND_Y,
          duration: 120,
        });
        this.later(side, 140, token, () => {
          this.pose(side, "idle");
          this.busy[side] = false;
          this.motionKinds[side] = "idle";
        });
      });
      return;
    }
    arenaBus.dispatchEvent(
      new CustomEvent("move-started", { detail: { side, move, preview } }),
    );
    this.motionEnds[side] = this.time.now + definition.steps.at(-1)!.at + 90;
    if (preview) this.moveLabel(side, move, "MOVE LAB");
    for (const [i, step] of definition.steps.entries()) {
      const apply = () => {
        this.pose(side, step.pose);
        const duration =
          step.pose === "idle"
            ? 90
            : Math.min(
                85,
                (definition.steps[i + 1]?.at ?? step.at + 90) - step.at,
              );
        this.tweens.add({
          targets: actor,
          x: attackMotionX(this.fighters[side], this.bases[side], this.actors[1 - side].x,
            dir, step.advance, !!step.impact),
          y: attackMotionY(this.fighters[side], this.baseline(side, step.pose), step.lift),
          duration,
          ease: step.lift ? "Sine.easeOut" : "Quad.easeOut",
        });
        if (!MALE_ATTACK_PROFILES[this.fighters[side]] && (move === "finisher" || move === "launcher"))
          this.afterimage(side, FIGHTER_STYLES[this.fighters[side]].color);
        if (step.impact)
          this.later(side, duration, token, () => {
            if (MALE_ATTACK_PROFILES[this.fighters[side]])
              this.maleWeaponTrail(side, move, step.pose);
            this.impact(side, move, event, step.impact === "main", preview);
          });
        if (i === definition.steps.length - 1)
          this.later(side, duration, token, () => {
            this.busy[side] = false;
            this.motionKinds[side] = "idle";
            this.continueMotion(side);
          });
      };
      if (step.at === 0) apply();
      else this.later(side, step.at, token, apply);
    }
  }
  private afterimage(side: number, color: number) {
    const actor = this.actors[side];
    const ghost = this.add
      .image(actor.x, actor.y, this.fighters[side], this.poses[side])
      .setOrigin(actor.originX, actor.originY)
      .setScale(FIGHTER_SCALE)
      .setFlipX(side === 1)
      .setRotation(actor.rotation)
      .setTint(color)
      .setAlpha(0.22);
    // Place afterimages behind the fighters, above the stage.
    this.children.moveBelow(ghost, actor);
    this.tweens.add({
      targets: ghost,
      alpha: 0,
      duration: 210,
      onComplete: () => ghost.destroy(),
    });
  }
  private moveLabel(side: number, move: AttackMove, prefix = "") {
    const style = FIGHTER_STYLES[this.fighters[side]];
    const label = this.add
      .text(
        side === 0 ? 24 : 936,
        114,
        `${prefix ? prefix + " / " : ""}${getMoveName(this.fighters[side], move).toUpperCase()}`,
        {
          fontFamily: "monospace",
          fontSize: "14px",
          fontStyle: "bold",
          color: style.hex,
          stroke: "#171421",
          strokeThickness: 4,
        },
      )
      .setOrigin(side === 0 ? 0 : 1, 0);
    this.tweens.add({
      targets: label,
      y: 102,
      alpha: 0,
      delay: 350,
      duration: 420,
      onComplete: () => label.destroy(),
    });
  }
  private impact(
    side: number,
    move: AttackMove,
    event: AttackVisual | undefined,
    main: boolean,
    preview: boolean,
  ) {
    const targetSide = 1 - side,
      target = this.actors[targetSide],
      dir = side === 0 ? 1 : -1;
    const x = this.bases[targetSide] - dir * 35,
      y = move === "sweep" ? 355 : move === "launcher" ? 255 : 285;
    const style = FIGHTER_STYLES[this.fighters[side]];
    if (MALE_ATTACK_PROFILES[this.fighters[side]]) {
      // Contact flashes stay on the opponent; the weapon trail stays on the attacker.
      const flash = this.add.graphics().setDepth(3);
      flash.lineStyle(main ? 3 : 2, 0xffe6bd, 0.9);
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        flash.lineBetween(x + Math.cos(angle) * 5, y + Math.sin(angle) * 5,
          x + Math.cos(angle) * 20, y + Math.sin(angle) * 20);
      }
      this.tweens.add({ targets: flash, alpha: 0, duration: 120, onComplete: () => flash.destroy() });
    } else this.slash(side, move, x, y);
    if (target?.scene) {
      target.setTint(main ? 0xffd2b6 : 0xfff5de);
      this.time.delayedCall(100, () => {
        if (target.scene) target.clearTint();
      });
      // A fighter already attacking keeps that action: simultaneous hits can trade.
      const reaction = getHitReaction(move, main);
      const attacking = this.motionKinds[targetSide] === "attack" ||
        (!!MALE_ATTACK_PROFILES[this.fighters[targetSide]] &&
          this.motionKinds[targetSide] === "letter" && this.contactActive[targetSide]);
      if (
        reaction === "knockdown" &&
        !attacking
      ) {
        this.knockdown(targetSide, dir);
      } else if (reaction && !this.busy[targetSide]) {
        const token = this.cancelMotion(targetSide);
        this.busy[targetSide] = true;
        this.motionKinds[targetSide] = "reaction";
        this.pose(targetSide, "guard");
        this.tweens.add({
          targets: target,
          x: this.bases[targetSide] + dir * (move === "finisher" ? 30 : 15),
          duration: 75,
          yoyo: true,
          repeat: 1,
        });
        this.later(targetSide, 320, token, () => {
          target.setPosition(this.bases[targetSide], GROUND_Y);
          this.pose(targetSide, "idle");
          this.busy[targetSide] = false;
          this.motionKinds[targetSide] = "idle";
          this.continueMotion(targetSide);
        });
      }
    }
    arenaBus.dispatchEvent(
      new CustomEvent("impact", { detail: { move, main } }),
    );
    if (!main) return;
    if (!preview && move !== "jab") this.moveLabel(side, move);
    if (!preview && move === "jab") return;
    const label = this.add
      .text(x, y - 42, preview ? "" : `−${event?.damage ?? 0}`, {
        fontFamily: "monospace",
        fontSize: move === "finisher" ? "35px" : "27px",
        fontStyle: "bold",
        color: style.hex,
        stroke: "#16121e",
        strokeThickness: 5,
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: label,
      y: y - 80,
      alpha: 0,
      duration: 580,
      onComplete: () => label.destroy(),
    });
    if (move === "finisher") this.cameras.main.shake(180, 0.006);
    else if (move === "overhead") this.cameras.main.shake(75, 0.002);
  }
  private maleWeaponTrail(side: number, move: AttackMove, pose: string) {
    const fighter = this.fighters[side];
    const profile = MALE_ATTACK_PROFILES[fighter];
    const actor = this.actors[side];
    if (!profile || !actor?.scene) return;
    const dir = side === 0 ? 1 : -1;
    const low = pose === "low";
    const y = GROUND_Y - (low ? 75 : 125);
    const tip = actor.x + dir * profile.reach;
    const trail = this.add.graphics().setDepth(2);
    const heavy = move === "overhead" || move === "finisher";
    if (fighter === "kurapika") {
      trail.lineStyle(2, 0xffe0a0, 0.8);
      for (let i = 0; i < 8; i++) {
        const x = actor.x + dir * (45 + (i * (profile.reach - 45)) / 7);
        trail.strokeEllipse(x, y + (low ? i * 2 : -i), 10, 5);
      }
    } else if (fighter === "chainsaw-fighter") {
      trail.lineStyle(heavy ? 3 : 2, 0xffd8bd, 0.8);
      for (const offset of [-6, 6]) {
        trail.beginPath();
        for (let i = 0; i < 9; i++) {
          const x = actor.x + dir * (55 + (i * (profile.reach - 55)) / 8);
          const ty = y + offset + (i % 2 ? 3 : -3);
          if (i === 0) trail.moveTo(x, ty);
          else trail.lineTo(x, ty);
        }
        trail.strokePath();
      }
    } else {
      const color = fighter === "gaban" ? low ? 0x9cf040 : 0xf25b68
        : FIGHTER_STYLES[fighter].color;
      trail.lineStyle(heavy ? 4 : 3, color, 0.75);
      const radius = fighter === "spiked-club-fighter" ? 38 : 52;
      trail.beginPath();
      trail.arc(tip - dir * 20, y, radius,
        dir === 1 ? -Math.PI * 0.65 : Math.PI * 0.35,
        dir === 1 ? Math.PI * 0.35 : Math.PI * 1.35);
      trail.strokePath();
    }
    this.tweens.add({ targets: trail, alpha: 0, delay: 40, duration: 140,
      onComplete: () => trail.destroy() });
  }
  private slash(side: number, move: AttackMove, x: number, y: number) {
    const fighter = this.fighters[side],
      style = FIGHTER_STYLES[fighter],
      dir = side === 0 ? 1 : -1;
    const g = this.add.graphics().setDepth(2);
    g.lineStyle(move === "finisher" ? 5 : 3, style.color, 0.9);
    if (move === "jab" || move === "thrust") {
      for (let i = -1; i <= 1; i++)
        g.lineBetween(x - dir * 75, y + i * 11, x + dir * 35, y + i * 4);
    } else if (move === "sweep") {
      g.beginPath();
      g.arc(x, y - 25, 75, 0.1 * Math.PI, 0.95 * Math.PI);
      g.strokePath();
    } else if (move === "overhead") {
      g.lineBetween(x - dir * 35, y - 105, x + dir * 25, y + 55);
      g.lineBetween(x - dir * 18, y - 95, x + dir * 36, y + 35);
    } else {
      g.beginPath();
      g.arc(
        x,
        y + 10,
        move === "finisher" ? 100 : 70,
        Math.PI * 0.85,
        Math.PI * 1.8,
      );
      g.strokePath();
      if (move === "finisher") {
        g.strokeCircle(x, y, 42);
        g.strokeCircle(x, y, 62);
      }
    }
    // Each weapon has its own trail language, in addition to the move silhouette.
    if (fighter === "kurapika") {
      g.lineStyle(2, style.color, 0.85);
      for (let i = 0; i < 9; i++)
        g.strokeRect(x - dir * i * 14, y - 4 + Math.sin(i * 0.8) * 13, 10, 7);
    } else if (fighter === "mitsuri") {
      g.lineStyle(3, style.color, 0.7);
      g.beginPath();
      for (let i = 0; i < 24; i++) {
        const px = x - dir * 100 + dir * i * 6,
          py = y + Math.sin(i * 0.5) * 20;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
    } else if (fighter === "mikasa") {
      g.lineStyle(3, style.color, 0.75);
      g.lineBetween(x - 42, y - 42, x + 42, y + 42);
      g.lineBetween(x + 42, y - 42, x - 42, y + 42);
    } else if (fighter === "gaban") {
      for (const [offset, color] of [
        [-22, 0xf25b68],
        [22, 0x9cf040],
      ]) {
        g.lineStyle(4, color, 0.9);
        g.beginPath();
        g.arc(x + offset, y, 55, Math.PI * 0.8, Math.PI * 1.8);
        g.strokePath();
      }
    } else if (fighter === "spiked-club-fighter") {
      g.lineStyle(4, style.color, 0.9);
      g.strokeCircle(x, y, 25);
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        g.lineBetween(
          x + Math.cos(angle) * 32,
          y + Math.sin(angle) * 32,
          x + Math.cos(angle) * 54,
          y + Math.sin(angle) * 54,
        );
      }
    } else if (fighter === "chainsaw-fighter") {
      g.lineStyle(3, 0xffe1d6, 0.9);
      g.beginPath();
      for (let i = 0; i <= 16; i++) {
        const px = x - dir * 75 + dir * i * 8,
          py = y + (i % 2 ? 12 : -12);
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
    } else if (fighter === "scythe-warrior") {
      g.lineStyle(5, style.color, 0.8);
      g.beginPath();
      g.arc(x, y, 80, Math.PI * 0.65, Math.PI * 1.9);
      g.strokePath();
    } else if (fighter === "yoo-mira") {
      g.lineStyle(4, style.color, 0.85);
      g.lineBetween(x - dir * 65, y + 38, x + dir * 42, y - 48);
      g.lineStyle(1, 0xfff2d4, 0.9);
      g.lineBetween(x - dir * 60, y + 34, x + dir * 47, y - 52);
    } else {
      g.lineStyle(5, style.color, 0.75);
      g.lineBetween(x - dir * 50, y + 42, x + dir * 35, y - 48);
    }
    for (let i = 0; i < (move === "finisher" ? 14 : 8); i++) {
      const a = (i * Math.PI) / 4;
      g.lineBetween(
        x + Math.cos(a) * 12,
        y + Math.sin(a) * 12,
        x + Math.cos(a) * 38,
        y + Math.sin(a) * 38,
      );
    }
    this.tweens.add({
      targets: g,
      alpha: 0,
      duration: move === "finisher" ? 380 : 240,
      onComplete: () => g.destroy(),
    });
  }
  private finishPose(winnerSide: number | null) {
    this.finished = true;
    this.actors.forEach((actor, side) => {
      this.cancelMotion(side);
      this.busy[side] = true;
      actor.clearTint().setScale(FIGHTER_SCALE);
      if (winnerSide === null) {
        this.pose(side, "guard");
        this.tweens.add({
          targets: actor,
          x: this.bases[side],
          y: GROUND_Y,
          duration: 180,
        });
      } else if (side === winnerSide) {
        this.pose(side, "guard");
        actor.setPosition(this.bases[side], GROUND_Y);
      } else {
        this.pose(side, "knockdown");
        actor.setRotation(0).setAlpha(1);
        this.tweens.add({
          targets: actor,
          x: this.bases[side],
          y: this.baseline(side, "knockdown"),
          duration: 400,
          ease: "Quad.easeOut",
        });
      }
    });
  }
  update() {
    this.actors.forEach((actor, i) => {
      if (!this.busy[i] && !this.finished) actor.y = GROUND_Y;
      const lift = Math.max(0, GROUND_Y - actor.y);
      this.shadows[i]
        ?.setX(actor.x)
        .setScale(Math.max(0.45, 1 - lift / 230), 1)
        .setAlpha(0.65 - Math.min(0.35, lift / 300));
    });
    const actor = this.actors[0];
    if (actor?.scene)
      arenaBus.dispatchEvent(
        new CustomEvent("typing-anchor", {
          detail: {
            x: (actor.x / 960) * 100,
            y: ((actor.getBounds().top - 14) / 480) * 100,
          },
        }),
      );
  }
}
export default function Arena({
  left,
  right,
  onReady,
  typingPrompt,
}: {
  left: Fighter;
  right: Fighter;
  onReady: (ready: boolean) => void;
  typingPrompt: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const scene = useRef<ArenaScene | null>(null);
  const [progress, setProgress] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const selection = useRef([left, right]);
  selection.current = [left, right];
  useEffect(() => {
    if (!ref.current) return;
    onReady(false);
    setLoaded(false);
    let disposed = false;
    const update = () => {
      if (disposed) return;
      setLoaded(true);
      onReady(true);
    };
    const arenaScene = new ArenaScene(
      () => selection.current,
      update,
      (value) => { if (!disposed) setProgress(value); },
    );
    scene.current = arenaScene;
    // Keep the prompt attached to the sprite without React renders per frame.
    const followFighter = (e: Event) => {
      const { x, y } = (e as CustomEvent<{ x: number; y: number }>).detail;
      ref.current?.style.setProperty("--fighter-x", `${x}%`);
      ref.current?.style.setProperty("--fighter-y", `${y}%`);
    };
    arenaBus.addEventListener("typing-anchor", followFighter);
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: ref.current,
      width: 960,
      height: 480,
      transparent: true,
      pixelArt: true,
      antialias: false,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      scene: [arenaScene],
      audio: { noAudio: true },
      banner: false,
    });
    const resize = new ResizeObserver(() => game.scale.refresh());
    resize.observe(ref.current);
    return () => {
      disposed = true;
      if (scene.current === arenaScene) scene.current = null;
      resize.disconnect();
      arenaBus.removeEventListener("typing-anchor", followFighter);
      game.destroy(true);
    };
  }, []);
  useEffect(() => {
    scene.current?.setFighters([left, right]);
  }, [left, right]);
  return (
    <div
      ref={ref}
      className="phaser-arena"
      role="group"
      aria-label={`${left} and ${right} in the Nightfall Rooftop arena`}
    >
      {loaded && typingPrompt}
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
