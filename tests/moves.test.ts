import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  ATTACK_MOVES,
  MOVES,
  getAttackMove,
  getMoveName,
} from "../shared/moves";
import { FIGHTERS } from "../shared/game";

test("word length, clean launchers and limit breaks select distinct moves", () => {
  assert.equal(getAttackMove(4, 1, false), "jab");
  assert.equal(getAttackMove(6, 1, false), "thrust");
  assert.equal(getAttackMove(7, 1, false), "sweep");
  assert.equal(getAttackMove(8, 1, false), "overhead");
  assert.equal(getAttackMove(8, 3, false), "launcher");
  assert.equal(getAttackMove(5, 6, false), "launcher");
  assert.equal(getAttackMove(5, 6, true), "finisher");
});

test("every move has exactly one main impact and returns to a grounded idle", () => {
  for (const move of ATTACK_MOVES) {
    const steps = MOVES[move].steps;
    assert.equal(steps.filter((s) => s.impact === "main").length, 1, move);
    for (let i = 1; i < steps.length; i++)
      assert.ok(steps[i].at > steps[i - 1].at, move);
    const last = steps.at(-1)!;
    assert.equal(last.pose, "idle", move);
    assert.equal(last.advance, 0, move);
    assert.equal(last.lift ?? 0, 0, move);
  }
  assert.equal(
    MOVES.finisher.steps.filter((s) => s.impact === "echo").length,
    1,
  );
});

test("all six original poses are exercised and exist for all four fighters", async () => {
  const atlas = JSON.parse(
    await readFile(
      new URL("../public/assets/fighters/frames.json", import.meta.url),
      "utf8",
    ),
  );
  const used = new Set(
    ATTACK_MOVES.flatMap((move) => MOVES[move].steps.map((s) => s.pose)),
  );
  assert.deepEqual([...used].sort(), [
    "attack",
    "guard",
    "idle",
    "low",
    "special",
    "windup",
  ]);
  for (const fighter of FIGHTERS) {
    assert.equal(
      new Set(ATTACK_MOVES.map((move) => getMoveName(fighter, move))).size,
      6,
    );
    for (const pose of used) {
      const rect = atlas[fighter].frames[pose];
      assert.ok(rect, `${fighter}/${pose}`);
      assert.ok(
        rect.x >= 0 &&
          rect.y >= 0 &&
          rect.x + rect.width <= 1536 &&
          rect.y + rect.height <= 1024,
        `${fighter}/${pose} bounds`,
      );
      assert.ok(
        Number.isFinite(rect.offsetY),
        `${fighter}/${pose} feet offset`,
      );
    }
  }
});
