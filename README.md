# dsh-token-peak

A **token-usage peak / idle indicator** for the DSH Web GUI, pinned to the
bottom of the left sidebar (the row above the settings button, right-aligned).
It shows, based on the current time, whether you are inside a peak period or
an idle period for token usage.

## What you see

A small pill on the right side of the sidebar footer row (above the settings
button) that shows **only the current period**:

```
[● Peak]   or   [● Idle]
```

- Amber = **peak**, green = **idle**; color and text switch live with the clock;
- hover the pill for the current time, the next transition and all peak ranges;
- click it to open the settings card: current status, next-transition countdown,
  a 24h strip (amber = peak, green = idle, marker at now), add/remove peak
  ranges (midnight wrap supported, e.g. 23:00–09:00), one-click presets
  (day / night / all-day / work hours), per-weekday status override, reset, hide;
- when hidden the pill becomes a tiny `◎` button that re-expands on click;
- settings persist to browser `localStorage` (`dsh.tokenPeak.v1`), never uploaded.

Default schedule: `09:00–12:00` and `14:00–18:00` are peak, everything else
is idle — fully customizable from the widget's own settings card.

## Install

Browser-only plugin (the host half is a no-op stub). Recommended install from
GitHub (once the repository is public):

```bash
dsh plugin --profile web add github:jaziel2006/dsh-token-peak
```

For local development, install this directory as a local package instead:

```bash
dsh plugin --profile web add link:D:/dsh-plugins/dsh-token-peak
```

`dsh plugin add` forwards to pnpm and automatically appends any package that
declares `dsh.bundle` to the profile's `dsh.profile.bundles` layer list.
**Restart DSH Web / DSH Desktop** after installing, then refresh the page.

Remove with:

```bash
dsh plugin --profile web remove dsh-token-peak
```

## Configuration

Everything is configured inside the widget (click the capsule → settings
card); no profile config is involved. The "Peak ranges", "Presets" and
"Daily status" sections are all **collapsed by default** — click a section
header to expand it:

- **Peak ranges**: any number of `HH:MM` ranges; start > end wraps midnight;
- **Presets**: one-click "Day 09–12 · 14–18" (the only preset, i.e. the
  default peak schedule);
- **Daily status**: pick "Follow / Peak / Idle" for each weekday (Sun–Sat); a
  manually forced day stays that status all day, ignoring the ranges (e.g.
  force Saturday idle);
- **Hide**: collapses the widget to a tiny `◎` restore button.

Persistence (`localStorage["dsh.tokenPeak.v1"]`):

```json
{
  "ranges": [{ "start": 540, "end": 1380 }],
  "hidden": false,
  "dayOverrides": { "0": "idle", "6": "peak" }
}
```

- Times are stored as minutes-of-day (0–1439; end may be 1440 for 24:00);
- `dayOverrides` keys are `Date.getDay()` weekday indices (0 = Sunday …
  6 = Saturday), values `"peak"` / `"idle"`; absent or any other value means
  "follow the schedule";
- Invalid data is ignored and falls back to defaults.

## Development

```
src/index.ts      host entry (no-op stub)
src/client.ts     browser source (UMD + inline types, family style)
lib/client.js     build artifact (same file with types stripped; what loads)
cordis.patch.yml  bundle patch inserting the token-peak plugin row
```

After editing `src/client.ts`, keep `lib/client.js` in sync (or run
`pnpm build` inside a checkout that has tsdown installed).
