# Economic sanctions and financial warfare (1 December 2026)

The owner asked for ideas for financial warfare and picked eight of them: 1, 3, 5, 6, 8, 12, 14 and 24. All of
them are worked out from records every player can read, so both sides and every visitor see the same result. The
server has never checked trade deals, and it still doesn't: an embargo is enforced the same way war already
suspends deals. Client code lives in `game/edictum.html`, in the sections "economic sanctions" and
"currency unions", which sit just before the Nation page speed section.

## 1. Embargo

`n.emb {id: {t}}` is stored on the embargoing nation's own shared record. While it stands:

- every deal between the two stops; `economy()` suspends it, as war does, with `d.sx = 'emb'`;
- the embargoing side's own copies of those deals end at once (`sxEndDeals`);
- no new deal can be signed either way (`sxDealWhy` in `proposeDeal`, `acceptDeal`, `npcVerdict`,
  `trSignOpen`, and in `trOpenTaker` for open offers).

Rules:

- It stands at least `SX_MIN` (7 days) before it can be lifted.
- At most `SX_MAX` (5) nations can be sanctioned at once.
- A nation founded less than `SX_NEW` (3 days) ago can't be targeted.
- You can't sanction a nation you have a trade agreement with.
- It costs `SX_GW` goodwill with the target.

## 3. Export ban

`n.exb {id: {res: t}}` stops any deal that sends that resource to that nation, whoever proposed it (`d.sx = 'exb'`).
Other deals keep running. It stands at least `SX_BAN_MIN` (a day).

## 5. Assembly sanctions

A new resolution kind, `sanction` (`tg: 's'`), sits beside commend and condemn in the shared engine slice. The server
copy is regenerated with `node tools/build-civic.mjs`.

- It names one nation and never enters the rulebook.
- It needs two votes for every one against.
- It can't name a nation in its first fortnight, or one not seen for a fortnight.

Once passed, it marks the nation for `ASM_SANC` (14 days):

- every deal between that nation and an Assembly member delivers `SX_LEVY` (25%) less, both ways (`sxLevyOf` in
  `economy()`);
- its cities lose 4 mood;
- computer nations ask 25% more of it (`ASM_MK.s`).

## 6. Sanctions breakers

A member still trading with the sanctioned nation once `SX_GRACE` (a day) has passed is a breaker.

- It is named on the Sanctions tab: live from the deals, and from records.
- It is named in the region's happenings.
- Its own record keeps the fact (`n.sxb [{tg, c, t}]`, written by a commit hook).
- The reputation rules (`functions/reputation-rules.js` and the game's copy) read `n.sxb` and give the label
  "Sanctions Breaker" for 30 days. Computer nations ask 10 more affinity before they sign a treaty with a breaker.

## 8. Customs union

A trade bloc's common tariff (`ct`) now has a level, `ctl`: 10, 20 or 30%. The levels are `AL_CT_LEVELS`, checked by
`alEdit`. A bloc that set its tariff before levels existed counts as 20%.

- Members' imports from outsiders pay the tariff at that rate. `tariff[i]` is now a rate, not a flag.
- Deals between a member and an outsider flow half that rate less (`d.cuf`).
- The customs add `1% + level/20%` to each member's prosperity.

## 12. Ratings downgrade

A covert operation, kind `r`, the sibling of counterfeiting. A successful one drops the target's credit rating a
notch for 24 hours.

- New import quotes cost the target 3% more, halved by Counter-Intelligence (`cuDowngrade`, `cuTradeQuote`).
- The almanac shows the lower rating.
- The daily currency job (`downgradesOf`, then `indicators` `credit`) counts the lower rating in monetary
  credibility.

Incidents do not stack. The operation opens after a nation's first signed trade, as counterfeiting does.

## 14. Currency union

How a union forms and stands:

- The issuer offers: `n.cuo {member: t}`, at most 4 members.
- The adopter accepts: `n.cuu {a, t}`.
- The union stands while both records say so (`cuIssuerOf`).

While it stands, the member shows the issuer's currency (`cuOf`, `cuE`) everywhere except its own Customise page, and
trades with the issuer at par and 5% more freely. In the job (`unionsOf`):

- The issuer gains 2 prestige per member, at most 6.
- If the issuer withdraws (`n.cuw`), its former member loses 15 prestige for a week.
- A member that leaves by itself (`n.cul`) loses 8 for three days.

## 24. Peace terms, treaties, edicts, achievements

- **Peace terms:** a peace offer can carry the pledge "Lift my sanctions on them with the peace" (`n.ptsx`). The
  pledge is kept the moment peace comes into force.
- **Treaties:** a trade agreement in force lifts both sides' sanctions on each other, each side's own commit hook
  removing its own.
- **Edicts:** five follow-up edicts (`SX_ISSUES`, never drawn at random), each sent when something happens:
  `sx-hit` (an embargo laid on you), `sx-smuggle`, `sx-lobby` (after you embargo), `sx-asm` and `sx-named`.
- **Achievements:** Iron Curtain, Hold the Line, Peace Dividend, Sanctions Breaker (secret) and Reserve Currency.

## Where to see it

- The Diplomacy page's new Sanctions tab, and a "Sanctions" button on each relation.
- The Trade page: deal statuses, the deal preview, and the partner list.
- The Assembly's proposal form, which now has a "Sanctions" kind.
- The Exchange Bureau, which now has a "Currency union" section.
- The Intelligence page, which now offers the downgrade.
- The bell, the region's happenings and the Help pages.

## Tests

- `test/sanctions.test.mjs` (in `npm run test:fx`) covers the record cleaning, deal pauses and refusals, the economy
  hooks, the Assembly kind, reputation, customs levels, the downgrade, union prestige, peace and treaty lifting, and
  the edicts.
- `test/sanctions-page.mjs` (`npm run test:sanctions`, a CI browser suite) covers, in a browser: the tab, an embargo and an
  export ban on computer nations, the least time before lifting, the peace pledge, the new operation, and a phone.
