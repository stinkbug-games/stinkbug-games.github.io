# Stinkbug Games

Hi! This is the website for **Stinkbug Games**, my little art studio. I'm Tim, an artist in the UK. I paint, build props out of cardboard and foam, make masks, mess about in 3D and help other artists bring their projects to life.

The site is my desk late at night: one lamp on, glue sticks running low, projects all over the cutting mat. It's rendered like a PS2 game, because that's the lighting my brain lives in. Every project is a file on the mat. Pick one up and it spills open.

It's plain HTML, CSS and JavaScript. No framework, no build step, nothing to install. Just files.

**Come and have a look:** <https://stinkbug-games.github.io/>

## What's in the box

```
index.html           The page: every heading, picture and button, in order
assets/
  css/style.css      How it looks: colours, layout, the 3D desk and the animations
  js/main.js         What it does: tilting the card, dropping the files, opening them
  work/              Pictures and clips of my work (see "Adding new work" below)
  tex/               Tiny textures: the pine desk, mat grime and film grain
.nojekyll            Tells GitHub Pages to serve the files exactly as they are
```

## Running it on your own computer

You can double-click `index.html`, but some browsers get fussy about pages opened straight from a file. It's happier with a tiny local web server, run from this folder:

```sh
python -m http.server 4321
```

Then open <http://localhost:4321> in your browser. Press `Ctrl+C` in the terminal when you're done.

## How it works (the fun bit)

### The desk is a lie

There's no real 3D here. The desk (`.table`) is a flat box that CSS tips backwards with `transform: rotateX(45deg)`, and its parent (`.scene`) adds `perspective`, which plays the camera.

A long desk tipped back like that goes all wonky when you scroll. So `main.js` keeps moving the hinge point (`--py`) as you go, and the camera glides along the desk instead.

### Messy, but the same mess every time

Each file gets its own little nudge, turn and lift (`--x`, `--y`, `--r` and `--z`), so nothing lines up neatly. The numbers come from a seeded random number generator: give it the same starting number (the "seed") and it hands back the same numbers every time. So the desk is a tip, but it's the same tip on every visit.

### Faking a PS2

- **Crunchy pictures:** the pictures on the desk are tiny copies (240px wide, 72 colours, dithered) that the browser stretches up. That's where the soft, blurry old-game texture comes from.
- **Lamplight:** one layer over the whole page (`.lamplight`) paints the warm pool of lamp light, the dark corners, the grain and some faint scanlines.
- **Props:** the pencil, ruler, knife and the rest of the clutter are drawn entirely in CSS. No pictures at all.

### Opening a file

Clicking a file opens a `<dialog>` (the browser's built-in pop-up). The pictures, videos and the little paper note inside are built from the file's `data-` attributes. Then everything flies out of the file to its spot, using the [Web Animations API](https://developer.mozilla.org/docs/Web/API/Web_Animations_API).

Click a picture to get up close. The arrow keys flick between pictures or files, and Esc puts things back down.

### Being kind to everyone

- **Reduced motion:** if your device asks for less movement, the animations switch off and the desk lies flat. A one-line script in `<head>` checks before anything is drawn.
- **Keyboards and screen readers:** you can get everywhere with a keyboard, and every picture has a description.
- **Speed:** pictures only load when they're about to be seen (`loading="lazy"`), and the big versions only load when you open a file.

## Adding new work

Each piece is one `<li class="piece">` inside `<ul class="pieces">` in `index.html`. Here's how I add one:

1. **Make the pictures.** Each picture comes in a few sizes in `assets/work/`, all as `.webp`:
   - `name.webp`: about 640px wide. The tidy master copy the crunchy ones are made from.
   - `name-ps2.webp`: 240px wide, squashed to 72 colours and dithered, for the file on the desk.
   - `name-dither.webp`: the same treatment at about 360px wide, for the open file.
   - `name-lg.webp`: about 1400px wide and sharp, for the close-up.

   The crunchy ones are made with Pillow (Python): shrink, then `quantize(colors=72, dither=FLOYDSTEINBERG)`, saved as lossless WebP so the dither dots stay crisp.

   A video needs `name.mp4` and a still frame called `name-poster.webp`.
2. **Add the file.** Copy an existing `<li class="piece">…</li>` block and change:
   - `data-cat`: which filter it lives under (`paint`, `3d`, `wear` or `collab`).
   - `data-images`: the picture names, separated by spaces, best one first. Put `video:` in front of a clip's name, or `youtube:` in front of a YouTube video's id (the bit after `v=` in its link).
   - `data-title`, `data-caption` and `data-credit`: what goes on the paper note.
   - `data-story` and `data-alts`: optional. A longer story, and a description of each extra picture, separated by `|`.
   - The `<img>` `src` and `alt`, and the title on the file.
   - The `+N` badge: how many extra pictures are inside.

You don't need to place it anywhere. It finds its own spot on the desk.

## Thank yous

- **Fonts:** [Syne](https://fonts.google.com/specimen/Syne), [Atkinson Hyperlegible](https://fonts.google.com/specimen/Atkinson+Hyperlegible) and [Spectral](https://fonts.google.com/specimen/Spectral), from Google Fonts.
- **Client projects:** shown with love and thanks to the artists and studios credited on each file.
- **Harold and Dorito:** the mushroom character is by @okaytattoos.

The artwork, photos and videos are © Stinkbug Games, or belong to the clients credited, so please don't reuse them. My Magic-style proxy cards are fan art and never for sale.

Want something made? [Get in touch for commissions and collaborations!](mailto:timothy.e.martian@gmail.com?subject=Commission%20enquiry)
