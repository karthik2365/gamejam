# Character assets

The character images were supplied by the user in `/Users/diddikarthik/Desktop/Pixel Characters`.

The eight PNG files in `public/assets/fighters/` are byte-for-byte copies of the originals. No image generation, background removal, cropping, resampling, or other pixel modification was performed. The originals already contain alpha transparency. Their hidden RGB channels include a smoky backdrop, which some image viewers display despite alpha transparency.

Each action sheet is 1536 × 1024 RGBA and contains six distinct poses, not a uniform animation strip. Some weapons cross a nominal 512 × 512 grid. `frames.json` therefore defines custom frame rectangles with three pixels of padding around each connected character silhouette. The rectangles are for runtime texture views; the underlying images remain unchanged.

Pose names, in reading order: `idle`, `attack` (horizontal strike), `windup` (overhead or aerial pose), `low` (low strike), `special` (airborne strike), `guard` (ready or defensive pose). These are animation associations selected for this game rather than labels in the source artwork. Feet sit at `originY: 1`; `originX` estimates the fighter body axis to avoid centering on long weapons. `offsetY` is in source pixels and lifts airborne poses. Apply a single source scale across poses to preserve crouching and jumping proportions.

Characters: Maki, Mikasa, Kurapika, Mitsuri. Each portrait is 1024 × 1536 RGBA. The source directories contain no license or attribution documents. No generated-asset prompts exist because no images were generated or edited.

## Lossless WebP delivery copies

The application uses `.webp` delivery copies encoded with `cwebp -lossless`; the original PNG copies remain unchanged. Verification with Pillow compared decoded RGBA pixels against each original PNG: all eight images have exactly matching alpha values and exactly matching RGBA values at every pixel whose alpha is greater than zero. RGB values beneath fully transparent pixels may be discarded by the encoder and do not affect the visible image. `frames.json` now references the WebP delivery copies.

Total original PNG size: 11,808,342 bytes. Total WebP size: 5,213,420 bytes (55.8% smaller). No visual edits were made.

Original PNG copies are preserved in `original-assets/fighters/`; only the lossless WebP copies are sent to browsers. The original Desktop files are untouched.

## Spiked Club Fighter

Imported `character.png`, `action-poses.png`, and `knockdown.png` from the user's `Spiked Club Fighter` folder. The three original PNGs are preserved unchanged in `original-assets/fighters/`. Their delivery textures use `cwebp -lossless -exact`, with decoded RGBA equality checked against each original. No artwork was generated, resampled, or retouched.

Its six sheet cells map to idle, running attack, airborne special, horizontal windup, low strike, and guard. Custom frame anchors and alpha-derived foot/body contact keep the sprite grounded, including the supplied knockdown pose.


## Sunset Temple arena

`public/assets/stages/sunset-temple.png` is the temple courtyard map supplied by the user on 12 December 2026. The PNG is copied without pixel edits. It replaces the procedural rooftop stage. Rendering preserves its aspect ratio and aligns the image bottom with the arena bottom; sprite ground contacts stay on the shared floor plane. `shared/stage.ts` provides the image path and stage name for the arena and VS intro.
