# Golden Glove: notes for coding agents

A standalone gift game, not a jacob.gg daily game: no kit, no leaderboard worker, no hub registration.
It only borrows the house workflow from `../jacob.gg/PLAYBOOK.md` (repo layout, commit identity, Pages deploy).

- Everything personal (names, messages, creator score, creator-mode switch) is in `site/js/config.js`.
- Attack patterns (`site/js/patterns.js`) are seeded and must stay fair: fast things get a warning marker, beams
  show their lane first. After changing a pattern run `npm run e2e`; the robot must still finish with zero hits.
- Test hooks (`window.__gg`) exist only on localhost. Never enable them on the published page.
- Local port 8088. Tests: `npm run e2e` (system Chrome through playwright-core).
- Commit as `biccyanzac-pixel <285977456+biccyanzac-pixel@users.noreply.github.com>`.
- Deploy: `git subtree split --prefix site -b gh-pages && git push -f origin gh-pages`.
