# roguelike-deckbuilder-20261213

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jay8824188241-afk/roguelike-deckbuilder-20261213/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/jay8824188241-afk/roguelike-deckbuilder-20261213/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Emberbound — Deck of the Hollow Spire

A complete roguelike deckbuilder in the browser. Climb a nine-floor branching map of battles,
elites, merchants, rest sites, mystery events and treasure rooms, drafting your deck card by card,
until you face the Hollow Spire itself on the top floor. Death ends the run; the seed decides the climb.

- **Combat**: draw 5, spend 3 ⚡ Energy, read every enemy's telegraphed intent (attack / defend / buff /
  debuff) before you commit. Block, Strength, Dexterity, Vulnerable, Weak and Burn all interact;
  Powers (Inflame, Ember Plating, Spireheart Form) reshape a fight.
- **Deckbuilding**: 28 original cards across common / uncommon / rare, card rewards after every fight
  (or skip to stay lean), permanent upgrades at rest sites and forge events, card removal at the merchant.
- **Run structure**: branching room map, elite relic drops, 10 relics, 4 potions, gold economy,
  gamble/shrine/fountain events, boss finale, run score and stats, seeded runs (`?seed=12345`).
- **Controls**: mouse (click cards, enemies, rooms) and keyboard (1–9 play a card, ←/→ + Enter to aim,
  E end turn, Esc cancel, D deck, M map, H help). No network, no build step, no dependencies.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
# hand in the entry (copies game/ + screenshots/ to /output and writes dossier.json):
node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=d1n6bjq8&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
