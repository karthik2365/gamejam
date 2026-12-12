import test from "node:test";
import assert from "node:assert/strict";
import { BattleEngine, EX_MAX, EX_DAMAGE } from "../shared/game";
import { BattleClient } from "../src/client";

function battle() {
  const engine = new BattleEngine("practice", "ex-test", { seed: 42, countdownDuration: 0 });
  engine.addPlayer("you", "Player", "gaban");
  engine.addPlayer("bot", "CPU", "mikasa");
  engine.ready("you", 1000);
  engine.ready("bot", 1000);
  engine.tick(1000);
  engine.drainEvents();
  engine.state.words = Array(100).fill("strike");
  return engine;
}

function charge(engine: BattleEngine, letters = EX_MAX) {
  const player = engine.player("you")!;
  for (let i = 0; i < letters; i++) {
    if (player.buffer === engine.state.words[player.wordIndex])
      engine.input("you", { round: 1, seq: player.lastSeq + 1, kind: "advance" }, 1001);
    const char = engine.state.words[player.wordIndex][player.buffer.length];
    assert.equal(engine.input("you", { round: 1, seq: player.lastSeq + 1, kind: "insert", char }, 1001), true);
  }
}

test("EX charges from correct letters, caps at full, and never auto-activates", () => {
  const engine = battle();
  charge(engine, EX_MAX + 2);
  engine.tick(1051);
  assert.equal(engine.player("you")!.meter, EX_MAX);
  assert.ok(!engine.drainEvents().some((event) => event.move === "finisher"));
});

test("special input spends full EX once without changing the current word or typing stats", () => {
  const engine = battle();
  charge(engine);
  engine.tick(1051);
  engine.drainEvents();
  const player = engine.player("you")!;
  const before = { buffer: player.buffer, wordIndex: player.wordIndex, accepted: player.accepted, clean: player.clean };
  const hp = engine.player("bot")!.hp;
  const action = { round: 1, seq: player.lastSeq + 1, kind: "special" as const };
  assert.equal(engine.input("you", action, 1052), true);
  assert.equal(engine.input("you", action, 1053), true);
  assert.equal(engine.input("you", { ...action, seq: action.seq + 1 }, 1054), true);
  engine.tick(1102);
  const hits = engine.drainEvents().filter((event) => event.move === "finisher");
  assert.equal(hits.length, 1);
  assert.equal(hits[0].damage, EX_DAMAGE);
  assert.equal(engine.player("bot")!.hp, hp - EX_DAMAGE);
  assert.equal(player.meter, 0);
  assert.deepEqual({ buffer: player.buffer, wordIndex: player.wordIndex, accepted: player.accepted, clean: player.clean }, before);
});

test("an empty EX input is a safe no-op and does not desynchronize later typing", () => {
  const engine = battle();
  assert.equal(engine.input("you", { round: 1, seq: 1, kind: "special" }, 1001), true);
  assert.equal(engine.input("you", { round: 1, seq: 2, kind: "insert", char: "s" }, 1002), true);
  assert.equal(engine.player("you")!.meter, 1);
  assert.equal(engine.player("you")!.buffer, "s");
  assert.ok(!engine.drainEvents().some((event) => event.move === "finisher"));
});

test("EX cannot activate with a stale round or after the fight ends", () => {
  const engine = battle();
  engine.player("you")!.meter = EX_MAX;
  assert.equal(engine.input("you", { round: 0, seq: 1, kind: "special" }, 1001), false);
  assert.equal(engine.player("you")!.meter, EX_MAX);
  engine.forfeit("you");
  assert.equal(engine.input("you", { round: 1, seq: 1, kind: "special" }, 1002), false);
  assert.equal(engine.player("you")!.meter, EX_MAX);
});

test("a fully charged EX can be used even without a WPM lead", () => {
  const engine = battle();
  engine.player("you")!.meter = EX_MAX;
  assert.equal(engine.player("you")!.pace, 0);
  engine.input("you", { round: 1, seq: 1, kind: "special" }, 1001);
  engine.tick(1051);
  assert.equal(engine.player("bot")!.hp, 100 - EX_DAMAGE);
  assert.equal(engine.player("you")!.meter, 0);
});

test("the practice bot uses charged EX through the same special input rules", async (t) => {
  t.mock.timers.enable({ apis: ["Date", "setInterval"], now: 10000 });
  const client = new BattleClient();
  let specials = 0;
  client.onEvent = (event) => { if (event.type === "attack" && event.playerId === "bot" && event.special) specials++; };
  try {
    await client.practice("maki", "Player", 100, "gaban");
    for (let i = 0; i < 300; i++) t.mock.timers.tick(50);
    assert.ok(specials > 0);
    assert.ok(client.state.players[1].meter < EX_MAX);
  } finally {
    await client.stop();
    t.mock.timers.reset();
  }
});
