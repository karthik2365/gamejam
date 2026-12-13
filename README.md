<h1 align="center">Tutorial</h1>

<p align="center">
  <strong>Learn the rules. Find your rhythm. Win with your keyboard.</strong><br>
  A complete player guide to the five games in <strong>gamejam / dev</strong>.
</p>

<p align="center">
  <strong>Tile Type · Type Bomb · Tug of Type · Type Shooter · Type Fighter</strong>
</p>

---

## **Start here**

All five games turn **typing speed and accuracy** into a different kind of challenge. You type the displayed letters; the game turns them into musical notes, bomb passes, rope pulls, cannon shots, or fighting damage.

| Game | What typing does | Modes | Main goal |
| --- | --- | --- | --- |
| **Tile Type** | Clears moving tiles and plays musical notes | Solo | Complete increasingly fast song laps |
| **Type Bomb** | Passes a ticking bomb to your rival | Bot · Online 2-player | Win two rounds without the bomb exploding in your hands |
| **Tug of Type** | Pulls a rope toward your side | Bot · Online 2-player | Gain six net pulls |
| **Type Shooter** | Fires balls at word-carrying glass targets | Solo · Bot · Online 2-player | Survive in solo, or reach the coin goal in a match |
| **Type Fighter** | Earns damage and charges special attacks | Bot · Online 2-player | Win two fighting rounds |

> **Current branch behavior:** this version opens into the minigames hub. Other site pages are temporarily redirected to the hub, and the account button is disabled. Online modes require the configured multiplayer backend; a repository clone does not provision those services.

## **Unlock the next challenge**

The games currently unlock one at a time:

**Tile Type → Type Bomb → Tug of Type → Type Shooter → Type Fighter**

| To unlock | Complete this challenge |
| --- | --- |
| **Tile Type** | Available from the start |
| **Type Bomb** | Finish a complete Tile Type song run: all six laps |
| **Tug of Type** | Win a Type Bomb match against the bot |
| **Type Shooter** | Win a Tug of Type match against the bot |
| **Type Fighter** | Complete Type Shooter level 6, reaching level 7 |

Unlock progress is stored in **this browser's localStorage**. It survives a normal refresh, but clearing that storage removes the progress. It does not automatically follow you to another browser or device.

---

<a id="tile-type"></a>

## **01 · Tile Type**

![Tile Type gameplay on the live website, using Invincible mode](docs/screenshots/tile-type.jpg)

*Tile Type gameplay on the live website, using Invincible mode.*

**A musical typing challenge: every correct tile plays the next note.**

Choose a song, then type the letters on its moving tiles before they reach the word tape. This branch currently uses a **right-to-left layout**. The original top-to-bottom layout is still an option in the source.

### **How to play**

1. Select a song from the song list and begin typing its displayed letters.
2. Correct letters clear tiles and play the melody's next note.
3. Type faster to make the song play faster. Each lap also increases the minimum speed.
4. Complete the first three laps for **stars**.
5. Play a **five-second bonus round**, then complete laps four to six for **crowns**.

### **Hearts, score, and rewards**

- You start with **three hearts**. A wrong key or missed tile costs one.
- After losing a heart, the failed tile waits at the line for its correct letter, provided you have hearts remaining.
- Clearing a tile increases the score and earns **one coin**. Crown-lap tiles also earn **one XP** each.
- Losing all hearts ends the run. Completing all six laps finishes the challenge.
- **Invincible mode** gives unlimited hearts, but a run that uses it earns **no coins or XP**.

**Controls:** type the displayed letters; <kbd>Tab</kbd> restarts the song.

**Example:** clear the letters in order to keep the melody moving. Typing quickly helps, but preserving your hearts matters too.

View Tile Type source: `minigames/src/tile-type/game.js`

---

<a id="type-bomb"></a>

## **02 · Type Bomb**

![Type Bomb gameplay against a bot on the live website](docs/screenshots/type-bomb.jpg)

*Type Bomb gameplay against a bot on the live website.*

**A typing version of hot potato: finish the word and throw the danger away.**

Two characters sit facing each other. After the countdown, one receives the bomb. **Only its holder sees the word** and can type it.

### **How to play**

1. Type the word while holding the bomb to throw it to your rival.
2. Your rival receives **the same word** and must type it to throw the bomb back.
3. Once both players have typed that word, the game deals a new one.
4. Words grow from **3–4 letters** toward **7–9 letters** as the round continues.

### **Two ways to lose a round**

- The secret fuse expires at a random time **5–45 seconds** into the round. The bomb blinks for its final second. Its holder loses when it explodes.
- Holding it for **more than three seconds** also makes it explode in your hands.

If the fuse expires during a throw, the bomb lands before exploding. The first holder is random in round one and alternates in subsequent rounds. **The first player to win two rounds wins the match.**

**Rewards:** one XP per correct letter, **two coins per completed pass**, and **twenty extra coins for winning the match**.

**Controls:** <kbd>A–Z</kbd> types; <kbd>Backspace</kbd> fixes wrong letters; <kbd>Tab</kbd> restarts the current word. <kbd>Enter</kbd> starts a bot game or requests a rematch from the appropriate screen.

**Example:** you receive **spark**. Finish it within three seconds to throw the bomb across. Your rival must now type **spark** before returning it.

View Type Bomb source: `minigames/src/type-bomb/game.js`

---

<a id="tug-of-type"></a>

## **03 · Tug of Type**

![Tug of Type gameplay against a bot on the live website](docs/screenshots/tug-of-type.jpg)

*Tug of Type gameplay against a bot on the live website.*

**A word-by-word race that becomes a tug of war.**

Both players stand on a platform holding a rope. They see **the same word simultaneously**. The faster completion wins that word and pulls the rope one space toward its winner.

### **How to play**

1. Type the shared word accurately before your rival finishes it.
2. Correct partial progress makes the rope creep toward the player ahead.
3. Winning the whole word awards the full one-space pull.
4. A new word appears after a **half-second pause**.
5. Build **six net pulls** to drag your rival to the middle line and win. Their wins can pull the rope back.

The match has a **three-minute limit**. If time expires, the player whose side the rope is on wins; an exactly centered rope is a draw.

Wrong letters turn red and require Backspace. Bot opponents adapt around your typing pace and push harder when they are behind.

**Rewards:** one XP per correct letter, **two coins per word won**, and **twenty extra coins for winning the match**.

**Controls:** <kbd>A–Z</kbd> types; <kbd>Backspace</kbd> corrects; <kbd>Tab</kbd> restarts the word. The next word advances automatically after someone wins it.

**Example:** you win three words, then your rival wins one. Your net lead is two pulls; you still need four more net pulls to finish.

View Tug of Type source: `minigames/src/tug-of-type/game.js`

---

<a id="type-shooter"></a>

## **04 · Type Shooter**

![Type Shooter solo gameplay on the live website](docs/screenshots/type-shooter.jpg)

*Type Shooter solo gameplay on the live website.*

**A moving cannon, glass targets, and words that become ammunition.**

Your cannon cart rolls through a corridor of targets at different heights. Each target carries a word. **Every correct letter fires a ball; the final letter shatters the target.**

### **Targets and rewards**

| Target | Word length | Coins when destroyed |
| --- | --- | ---: |
| **Triangle** | 3–4 letters | **3** |
| **Diamond** | 5–6 letters | **5** |
| **Spiky orb** | 7 or more letters | **8** |

Accepted letters earn **one XP** each before power-up multipliers.

### **Solo: survive and climb levels**

- You have **three hearts**. A normal target reaching your cart crashes into it and costs a heart.
- Every **eight destroyed targets** advances the level.
- Targets arrive closer together and faster; additional English word lists introduce harder vocabulary.
- Later levels change the pixel-art scenery. Completing level six unlocks Type Fighter.
- **Do not type bomb words.** Completing one costs a heart. Leave bombs alone to let them pass.

### **Bot and online matches: race for coins**

Both players receive the same target field. Finish a target's word to claim its coins. Getting strictly ahead on a contested target can block your rival's shots on that target.

Choose a goal of **50, 100, 200, or 300 coins**. The first player to reach it wins. After **five minutes**, the player with more goal coins wins; equal scores draw. These matches do not use the solo heart system. Completing a bomb word instead freezes its typist for **three seconds**.

### **Power-ups**

Type a green cube's word to collect one power-up. Hold one at a time and press <kbd>Enter</kbd> to use it.

| Power-up | Effect |
| --- | --- |
| **2× coins** | Double coin awards for 15 seconds; bonus coins do not advance a multiplayer goal |
| **2× XP** | Double XP for 15 seconds |
| **Freeze rival** | Stop the opponent's typing inputs for 3 seconds; competitive modes only |
| **Unlimited ammo** | Automatically fire through targets for 5 seconds |

**Controls:** type a target's word; <kbd>Backspace</kbd> corrects or releases the current target depending on mode; <kbd>\</kbd> drops the selected word; <kbd>Enter</kbd> uses a power-up. In solo, <kbd>Esc</kbd> pauses and <kbd>Tab</kbd> restarts.

View Type Shooter source: `minigames/src/type-shooter/game.js`

---

<a id="type-fighter"></a>

## **05 · Type Fighter**

**A pixel fighting game where accurate typing earns attacks and fills EX.**

Choose **Kurapika, Scythe Warrior, Gaban, Chainsaw Fighter, or Spiked Club Fighter**. Fight a bot or an online opponent on the Sunset Temple stage. Your fighter appears on the left.

### **Match rules**

- Each fighter starts a round with **100 HP**.
- Rounds last **60 seconds**. A knockout wins immediately; at timeout, higher remaining HP wins. Equal HP draws the round.
- **Two round wins** take the match. A five-round cap prevents repeated draws from continuing indefinitely; round wins then decide the result.
- Both players type **one shared word**. Whoever finishes first advances both players to the next word automatically.
- Wrong letters require Backspace and break your clean streak.

### **How typing becomes damage**

The game compares both players' typing pace over the **latest five seconds**. A correct letter earns damage only while its typist is faster. Tied pace earns no normal damage.

| Clean-streak attack | Damage |
| --- | ---: |
| **Jab** | **1 HP** |
| **Thrust, sweep, or overhead** | **2 HP** |
| **Launcher** | **3 HP** |

The clean-letter milestones choose stronger hits: every sixth letter can trigger a thrust, every twelfth a sweep, every sixteenth an overhead, and every twenty-fourth a launcher, with stronger milestones taking priority.

**This branch uses grouped attack animations:** damage is calculated letter by letter, then released as a larger swing when the shared word finishes. The displayed HP drops when the weapon connects. The animations use the supplied actions, guard reactions, and knockdowns.

### **EX special: full meter + Enter**

1. Type **forty correct letters** to fill the EX meter.
2. Press <kbd>Enter</kbd> to spend the charge on a **six-damage special**.
3. EX has priority: **no normal hits land, and the opponent cannot counter with EX, during its 1.3-second protection window**.
4. Typing still counts during EX. Normal combat resumes afterward.

Gaban's special uses his two supplied EX images: a **red axe arc** followed by a **crossing slash**.

**Rewards:** one XP per correct letter, **five coins per round won**, and **twenty extra coins for winning the match**.

**Controls:** <kbd>A–Z</kbd> types; <kbd>Backspace</kbd> corrects; <kbd>Tab</kbd> restarts the word; <kbd>Enter</kbd> spends full EX; <kbd>Esc</kbd> leaves the match. Word changes are automatic in this version.

View Type Fighter source: `minigames/src/type-fighter/game.js`

---

## **What gets saved?**

| Item | Current behavior |
| --- | --- |
| **Game unlocks** | Saved in this browser's localStorage |
| **Coin balance** | In memory for this page load; resets on refresh for guests and signed-in players |
| **Minigame XP awards** | Displayed by the reward/header UI; current game reward functions do not save them permanently |
| **Some personal bests and preferences** | Stored locally by the individual games |

**Unlock progress and the coin wallet are separate.** A page refresh can keep your unlocked games while resetting your coins.

## **How multiplayer works**

Tile Type is solo. The other four games include bot matches and online two-player modes. Their shared multiplayer code uses **WebSockets, Cloudflare Workers, and Durable Objects**.

- **Bot matches:** the browser runs the local game referee.
- **Online matches:** the server tracks progress and decides pulls, passes, hits, goals, and winners. The shared lobby supports finding opponents, open matches, invitations, and rematches.
- **Rendering:** Tile Type, Bomb, Tug, and Shooter use canvas-based scenes with DOM/canvas typing overlays. Type Fighter uses the Phaser arena for its fighters.

These instructions describe the checked-in code. Running the frontend does not configure your own authentication, database, or multiplayer deployments.

## **Project and source**

**Repository:** karthik2365/gamejam — dev: `https://github.com/karthik2365/gamejam/tree/dev`<br>
**Upstream project:** usertypo/usertypo_: `https://github.com/usertypo/usertypo_`<br>
**License:** AGPLv3: `LICENSE` · **Import details:** `UPSTREAM.md`<br>
**Original upstream README:** `docs/UPSTREAM_README.md`

The sections below retain the upstream architecture and developer setup information. Their service names and configuration defaults describe the imported project.

---

## Architecture

| Layer | Host | Role |
|-------|------|------|
| Static frontend (SPA) | Cloudflare Pages | HTML/CSS/JS at usertypo.com |
| Multiplayer | Cloudflare Workers + Durable Objects | Real-time races (`usertypo-mp`) |
| Leaderboards | Cloudflare Worker + Supabase Postgres | Rankings (`usertypo-leaderboards`) |
| Database | Supabase | Postgres, RLS |
| Auth | Clerk | Sign-in / sessions |

Publishable/anon keys in `js/config/public.js` are safe to ship in the browser (and in a public repo). **Secret** keys (`sk_…`, `service_role`) stay only in Cloudflare Worker secrets / Clerk dashboards — never in committed files.

## Local setup

1. Clone the repo and install dependencies:

```bash
npm ci
```

2. Copy `.env.example` → `.env` and fill in your own Clerk / Supabase values (placeholders only in the example file).

3. Run the local static server:

```bash
npm run dev
```

Open `http://localhost:3000`. Multiplayer and leaderboards use the Cloudflare workers in `js/config/public.js` unless you override `MULTIPLAYER_SERVER_URL` / `LEADERBOARDS_WORKER_URL`. To run workers locally: `npm run worker:multiplayer:dev` and `npm run worker:leaderboards:dev`.

Useful scripts:

| Script | Purpose |
|--------|---------|
| `npm run dev` / `npm start` | Local Express static SPA + `/api/geo` |
| `npm run build:pages` | Rebuild `js/page-fragments.js` from `pages/` |
| `npm run build:cloudflare` | Build static `dist/` for Cloudflare Pages |
| `npm test` | Node test suite |
| `npm run worker:multiplayer:deploy:dev` | Deploy multiplayer worker (dev) |
| `npm run worker:leaderboards:deploy:dev` | Deploy leaderboards worker (dev) |

## Environment variables (names only)

| Name | Where | Secret? |
|------|-------|---------|
| `CLERK_PUBLISHABLE_KEY` | Browser / `.env` | No |
| `CLERK_SECRET_KEY` | Cloudflare Worker secrets | **Yes** |
| `SUPABASE_URL` | Browser + workers | No (URL) |
| `SUPABASE_PUBLISHABLE_KEY` | Browser | No |
| `SUPABASE_SERVICE_ROLE_KEY` | Cloudflare Worker secrets | **Yes** |
| `ALLOWED_ORIGINS` | Worker `wrangler.toml` | No |
| `MULTIPLAYER_SERVER_URL` | Local `.env` override | No |
| `LEADERBOARDS_WORKER_URL` | Local `.env` override | No |
| `WEB3FORMS_ACCESS_KEY` / `RESEND_API_KEY` | Optional contact | **Yes** |

See docs/architecture.md: `./docs/architecture.md` for the current stack.

## Ads

Visible Sponsored placeholder slots exist on results pages (home, leaderboards, room, dual).
No ad network is wired yet — when you pick a provider, configure scripts / `ads.txt` then.
Ads are not user-toggleable.

## Security notes

- Never paste secret keys into GitHub issues, PRs, or chat.
- Do not weaken Supabase Row Level Security for demos.
- Report vulnerabilities privately — see SECURITY.md: `./SECURITY.md`.

## Contributing

See CONTRIBUTING.md: `./CONTRIBUTING.md`.
