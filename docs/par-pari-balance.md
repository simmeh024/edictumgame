# Par Pari: the themes, replayed

Written by `node tools/pp-theme-balance.mjs` (docs/par-pari.md › Themes). Every computer nation of every region
(223 nations, 39 regions) met every other in every theme, 49,506 matches a theme, both sides laying their two
strongest cards there (as a defence left to itself does), the Lot seeded by the pair. Run it again after changing a
theme's cards, and before a season.

- **Attacker wins**: both sides play alike, so it stays near half of the matches not drawn.
- **Win ≥ 75% / ≤ 25%**: the nations that win three matches in four in the theme, or lose three in four. Many of
  either means the theme decides more than the nations do.
- **Spread**: how far the nations' win rates in the theme lie apart (a standard deviation). Higher: the theme sorts
  nations more sharply.
- **Favours / hardest for**: the kind of nation (the stat it stands out on most) that wins most and least in the
  theme, among kinds with three nations or more.

| Theme | Attacker wins | Drawn | Win ≥ 75% | Win ≤ 25% | Spread | Favours | Hardest for |
|---|---|---|---|---|---|---|---|
| The Treasury | 50% | 0% | 55 | 51 | 0.28 | low income tax (90%) | high income equality (9%) |
| The Forum | 50% | 0% | 52 | 49 | 0.27 | high science & technology (87%) | high social conservatism (11%) |
| The Legion | 50% | 0% | 46 | 39 | 0.25 | high science & technology (91%) | high weirdness (24%) |
| The Academy | 50% | 0% | 35 | 33 | 0.23 | high education (79%) | low tourism (22%) |
| The Grand Tour | 50% | 0% | 46 | 50 | 0.26 | high culture (85%) | low tourism (5%) |
| The Temple | 50% | 0% | 53 | 49 | 0.27 | high religiousness (94%) | low religiousness (6%) |
| Bread and Games | 50% | 0% | 44 | 41 | 0.25 | high tourism (85%) | low religiousness (12%) |
| The Green Earth | 50% | 0% | 48 | 55 | 0.27 | high eco-friendliness (87%) | low income tax (17%) |
| Law and Order | 50% | 0% | 51 | 51 | 0.27 | high safety (89%) | low tourism (22%) |
| The Plague Year | 50% | 0% | 39 | 47 | 0.25 | high education (79%) | high happiness (19%) |
| The Emperor’s Court | 50% | 0% | 50 | 54 | 0.28 | high militarism (93%) | low militarism (20%) |
| The Market | 50% | 0% | 53 | 53 | 0.27 | high tourism (87%) | low tourism (8%) |
| Saturnalia | 50% | 0% | 50 | 51 | 0.28 | low militarism (80%) | high militarism (7%) |
| A Golden Age | 50% | 0% | 51 | 48 | 0.27 | low corruption (81%) | low tourism (13%) |
| A Dark Age | 50% | 0% | 51 | 55 | 0.28 | high militarism (85%) | high science & technology (16%) |

## Choosing the theme

An attacker that chooses, of the three themes offered, the one it does best in wins 74% of its matches;
playing the theme of the day alone, 50%. The choice is worth +24 points to an attacker who knows its
nation, which is the skill the themes ask for. A defence lost costs half the Seals, as before.

## Home grounds

A region's nations in their home theme, against the same nations in the twelve on average: +5 points on
average. Largest: highcrags in law (+31 points), gilded in treasury (+25 points), australice in academy (+23 points). Smallest:
cloudspine in academy (−7 points), cedarshore in temple (−9 points), terra in forum (−15 points).

## Different themes, different nations

The ten best of each of the twelve themes are 83 different nations of 223. A nation's best theme and its
worst lie 75% apart on average: choosing the theme matters.
