import { test } from "node:test";
import assert from "node:assert/strict";
import { BattleEngine, wpm } from "../shared/game";
function battle(options = {}) {
  const e = new BattleEngine("friends", "test", {
    seed: 42,
    countdownDuration: 0,
    ...options,
  });
  e.addPlayer("a", "Alice", "maki");
  e.addPlayer("b", "Bob", "mikasa");
  e.ready("a", 1000);
  e.ready("b", 1000);
  e.tick(1000);
  e.drainEvents();
  return e;
}
function typeWord(e: BattleEngine, id = "a", now = 1001) {
  const p = e.player(id)!;
  for (const char of e.state.words[p.wordIndex])
    assert.equal(
      e.input(
        id,
        { round: e.state.round, seq: p.lastSeq + 1, kind: "insert", char },
        now,
      ),
      true,
    );
  const action = {
    round: e.state.round,
    seq: p.lastSeq + 1,
    kind: "submit" as const,
  };
  assert.equal(e.input(id, action, now), true);
  return action;
}
test("server requires real input sequence and a correct word", () => {
  const e = battle();
  assert.equal(e.input("a", { round: 1, seq: 1, kind: "submit" }, 1001), false);
  assert.equal(e.player("b")!.hp, 100);
  assert.equal(
    e.input("a", { round: 1, seq: 10, kind: "insert", char: "s" }, 1002),
    false,
  );
  assert.equal(
    e.input("a", { round: 0, seq: 2, kind: "insert", char: "s" }, 1002),
    false,
  );
});
test("completed words deal damage once even when retransmitted", () => {
  const e = battle();
  const action = typeWord(e);
  e.input("a", action, 1002);
  e.tick(1051);
  assert.equal(e.player("b")!.hp, 94);
  assert.equal(e.drainEvents().filter((e) => e.type === "attack").length, 1);
});
test("typos break a combo and cannot be hidden by deleting", () => {
  const e = battle();
  for (let i = 0; i < 3; i++) typeWord(e);
  assert.equal(e.player("a")!.clean, 3);
  const p = e.player("a")!;
  e.input(
    "a",
    { round: 1, seq: p.lastSeq + 1, kind: "insert", char: "z" },
    1002,
  );
  e.input("a", { round: 1, seq: p.lastSeq + 1, kind: "delete" }, 1002);
  typeWord(e);
  assert.equal(p.clean, 0);
  assert.equal(p.errors, 1);
});
test("same-window lethal attacks trade and produce a double knockout", () => {
  const e = battle();
  e.player("a")!.hp = 5;
  e.player("b")!.hp = 5;
  typeWord(e, "a");
  typeWord(e, "b");
  e.tick(1051);
  assert.equal(e.state.phase, "roundEnd");
  assert.equal(e.state.winner, null);
  assert.equal(e.state.reason, "Double knockout");
  assert.equal(e.player("a")!.wins, 0);
});
test("late inputs cannot change a finished round", () => {
  const e = battle({ roundDuration: 100 });
  e.tick(1101);
  const p = e.player("a")!;
  assert.equal(
    e.input("a", { round: 1, seq: 1, kind: "insert", char: "s" }, 1102),
    false,
  );
  assert.equal(p.chars, 0);
});
test("new rounds reject old-round inputs and reset input sequencing", () => {
  const e = battle({ roundDuration: 100, breakDuration: 50 });
  e.player("a")!.hp = 99;
  e.tick(1101);
  e.tick(1151);
  e.tick(1151);
  assert.equal(e.state.round, 2);
  assert.equal(e.player("a")!.lastSeq, 0);
  assert.equal(
    e.input("a", { round: 1, seq: 1, kind: "insert", char: "s" }, 1152),
    false,
  );
  assert.equal(
    e.input("a", { round: 2, seq: 1, kind: "insert", char: "s" }, 1152),
    true,
  );
});
test("only accepted completed characters count toward WPM", () => {
  const e = battle();
  const p = e.player("a")!;
  for (let i = 0; i < 20; i++) {
    e.input(
      "a",
      { round: 1, seq: p.lastSeq + 1, kind: "insert", char: "s" },
      1001,
    );
    e.input("a", { round: 1, seq: p.lastSeq + 1, kind: "delete" }, 1001);
  }
  assert.equal(wpm(p, 60000), 0);
  typeWord(e);
  assert.equal(p.accepted, 6);
});
test("special attack consumes meter and adds exactly six damage", () => {
  const e = battle();
  e.player("a")!.meter = 35;
  typeWord(e);
  e.tick(1051);
  const hit = e.drainEvents().find((e) => e.type === "attack")!;
  assert.equal(hit.special, true);
  assert.equal(hit.move, "finisher");
  assert.equal(hit.damage, 12);
  assert.equal(e.player("a")!.meter, 1);
});
test("forfeit ends match and disconnected players cannot rematch", () => {
  const e = battle();
  e.connected("b", false);
  e.forfeit("b");
  assert.equal(e.state.phase, "matchEnd");
  assert.equal(e.state.winner, "a");
  assert.equal(
    e.drainEvents().find((event) => event.phase === "matchEnd")?.winnerId,
    "a",
  );
  assert.equal(e.player("a")!.wins, 2);
  const id = e.state.id;
  e.rematch(2000);
  assert.equal(e.state.id, id);
});
