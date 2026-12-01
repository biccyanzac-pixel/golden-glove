# Lenny and the Golden Glove

A one-level Christmas present: a pixel-art pirate adventure with dodge-the-attack fights and a penalty shootout.

Play: https://biccyanzac-pixel.github.io/golden-glove/

- `site/` is the whole game (plain HTML, canvas and JavaScript modules; no build step). It is published to GitHub Pages from the `gh-pages` branch.
- `site/js/config.js` holds the names, the two messages, the creator's high score and the creator-mode switch.
- All art is drawn in code (`site/js/sprites.js`), all music and sound is generated with Web Audio (`site/js/audio.js`).
- No accounts, no network calls, no analytics. The personal best is kept in the browser's localStorage.
- Font: Press Start 2P, SIL Open Font License (`site/fonts/OFL.txt`).

## Working on it

```
npm install
npm run serve      # http://localhost:8088/
npm run e2e        # a robot plays the whole game in headless Chrome (both routes, a loss and retry, both endings, touch)
```

Publish: `git subtree split --prefix site -b gh-pages && git push -f origin gh-pages`
