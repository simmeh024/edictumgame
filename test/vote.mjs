// Votes on the open edict as a player does: on a wide screen each motion has its button; on a phone the bar at the foot of
// the screen (edBar, docs/edict-page.md) is where a motion is chosen, and then voted for.
export async function vote(page, id, o) {
  if (await page.isVisible('.ed-bar') && !(await page.$(`.ed-bar [data-act="ed-pick"][data-o="${o}"][aria-pressed="true"]`))) await page.click(`.ed-bar [data-act="ed-pick"][data-o="${o}"]`);
  await page.click(`[data-act="answer"][data-id="${id}"][data-o="${o}"]:visible`);
}
