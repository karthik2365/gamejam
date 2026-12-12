# Imported usertypo_ minigames

Tile Type, Tug of Type, Type Bomb, and Type Shooter are imported from:

- Repository: https://github.com/usertypo/usertypo_
- Branch: `dev`
- Pinned commit: `f4bf86b436689f0bf7968d28b53f2c49f3dcbef7`
- Copyright: the original usertypo_ authors and contributors.
- License: GNU Affero General Public License, version 3. See [LICENSE](./LICENSE).

The four game scripts, Tile Type songs, shared previews, original game and catalog
page fragments, icon font, and English word lists are unchanged upstream copies.
Original source comments and notices are retained.

Only the surrounding integration is new: `index.html`, `host.js`, and `host.css`
mount the original game APIs, supply shared site styling and notifications, and
connect the back link to this site's homepage. Tile Type uses its original page
markup and stylesheet. The React homepage mounts the original shared preview
renderer and adapts the upstream catalog's entrance and hover animations. These
host adapters are provided under AGPLv3. They do not replace game rules or game
rendering code.

Local modes: Tile Type solo; Tug of Type and Type Bomb versus bot; Type Shooter solo and versus bot. Online
matches, accounts, and rewards require the upstream service stack, which is not
configured here. No upstream account, database, or multiplayer service is used.

## Corresponding source

- [Tug of Type game.js](./minigames/src/tug-of-type/game.js)
- [Type Shooter game.js](./minigames/src/type-shooter/game.js)
- [Type Bomb game.js](./minigames/src/type-bomb/game.js)
- [Tile Type game.js](./minigames/src/tile-type/game.js)
- [Tile Type songs.js](./minigames/src/tile-type/songs.js)
- [Tile Type original page](./pages/minigames/tile-type.html)
- [Original animated catalog page](./pages/minigames.html)
- [Shared previews.js](./minigames/src/previews.js)
- [Host page](./index.html)
- [Host JavaScript](./host.js)
- [Host stylesheet](./host.css)
- [Download source bundle](./source.zip)
- [Complete upstream source at the pinned commit](https://github.com/usertypo/usertypo_/tree/f4bf86b436689f0bf7968d28b53f2c49f3dcbef7)

The source bundle includes imported source and dependencies, the host adapters,
and the relevant React integration source. When distributing or publicly hosting
these games, retain this notice, the AGPL license, and access to corresponding
source for any further modifications.
