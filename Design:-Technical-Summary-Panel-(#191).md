# Design: Technical Summary Panel (#191)

Design for [#191](https://github.com/ram290476/investor-dashboard/issues/191). **All screenshots use EXAMPLE data (ticker `EXAMPLE`). They are static mockups, not real ratings or predictions.** Mockup source: [`images/issue-191/mock.html`](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-191/mock.html), rendered with headless Chromium (Playwright) at 2x.

## Purpose
Show a mechanical, indicator-consensus summary for each of three horizons on the company page, following the conventions of TradingView Technical Ratings, Investing.com Technical Summary, Barchart Opinion and Trading Central. For each horizon it shows the rating, the signal counts behind it, the share of signals that are bullish vs bearish, and a short explanation.

## Placement
Company page, a full-width `.panel` placed **directly below the existing chart panel**. It uses the same panel styling as the rest of the dashboard: 13px radius, `surface`/`border` tokens, IBM Plex Sans for text and IBM Plex Mono for numbers and timestamps.

![Full panel, Industrial Dark (EXAMPLE data)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-191/01-panel-industrial-dark.png)

## Layout breakdown
1. **Header**: title "Technical Summary", subtitle "Indicator consensus by horizon", a **Method ⓘ** link/tooltip, and on the right the **as-of** timestamp ("As of <last bar close, market TZ> · data delayed").
2. **Three horizon rows** (Short-term = next week, Intermediate-term = 3 weeks–1 month, Long-term = next 3 months). Columns: horizon name + window | rating pill | bullish/bearish bar with "N% of signals bullish / M% bearish" and a 1–2 sentence explanation (plus event-risk note) | Buy · Neutral · Sell counts | expand chevron.
3. **Expanded detail** (per row): Moving Averages / Oscillators / Summary sub-ratings with counts and score; per-indicator table (value, vote); support and resistance levels.
4. **Footer**: consensus-not-probability note and the always-visible disclaimer.

![Short-term row expanded: MA / Oscillators / Summary, indicators, support/resistance (EXAMPLE data)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-191/02-short-term-expanded.png)

## Components
- **Rating pill**: Strong Buy / Buy (`up` tint), Neutral (`surface-2`/muted), Sell / Strong Sell (`down` tint). The text label is always shown, so color is never the only cue.
- **Consensus bar**: the `up` segment width is the bullish %, and the remainder is `down`. The labels say "of signals" so they don't read as probabilities.
- **Counts**: mono "Buy n · Neutral n · Sell n".
- **Event-risk note**: `warning` color, ⚠ icon, shown on the horizon whose window contains an earnings date or 8-K.
- **Agreement note**: "⚠ Low agreement" under the pill when horizons conflict.
- **Method tooltip**: lists the indicators, lookbacks and thresholds.
- **Disclaimer**: the text from #191, verbatim.

## States
- **Default**: all three horizons rated (above).
- **Expanded row**: one row open at a time is recommended. Collapsed by default except where noted in open questions.
- **Not enough data**: shown per horizon when the lookback history is insufficient (e.g. long-term needs ≥ 200 trading days). The row shows "—" and an italic reason. No error is raised.
- **Mixed signals**: the horizons don't align, so a "Low agreement" note and an explanation are shown.

![Not enough data (long-term) and mixed signals (EXAMPLE data)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-191/03-not-enough-data-mixed.png)

- **Alternate theme**: all colors come from theme tokens, so the panel works in all six themes. Clean Light is shown:

![Full panel, Clean Light (EXAMPLE data)](https://raw.githubusercontent.com/wiki/ram290476/investor-dashboard/images/issue-191/04-panel-clean-light.png)

## Scoring and label rules (from #191)
- Each indicator votes +1 (Buy), 0 (Neutral), -1 (Sell). The horizon score is the mean of the votes, in the range -1..+1.
- Labels (TradingView thresholds): **Strong Sell < -0.5 ≤ Sell < -0.1 ≤ Neutral ≤ 0.1 < Buy ≤ 0.5 < Strong Buy**. The same thresholds apply to the MA, Oscillator and Summary sub-ratings.
- **Bullish % = Buy / (Buy + Sell)** and Bearish % = 100 − Bullish %. Neutral votes are shown only in the counts. (Example: 7/3/4 gives 64% / 36% and a score of +0.21, so the rating is Buy.)
- Optional (Barchart-style): a strength reading vs the ticker's 200-session history, and a direction reading over the last 3 sessions.
- Explanation: a rule-based template naming the top contributing signals (Bedrock wording optional), plus support/resistance.

| Horizon | Lookbacks / votes |
|---|---|
| Short-term (next week) | Price vs 10/20 SMA/EMA, 20-day MA cross, RSI(14), Stochastic(14,3,3), MACD(12,26,9), 5-day performance, z-score unusual move |
| Intermediate (3 wks–1 mo) | Price vs 50 SMA, 20/50 and 50/100/200 crosses, ADX(14), Bollinger(20,2), OBV / 50-day avg volume, 1M performance |
| Long-term (3 months) | Price vs 100/150/200 SMA, 50/200 golden/death cross, 100/200 cross, 3M/6M/YTD performance. Fundamentals and filings are context only |

## Data inputs (existing)
Price history; the 20/50-day trend rule and trend-state pill (MA votes); z-score unusual move; period performance (1W/1M/3M/6M/YTD); fundamentals/company metrics (context only); news & sentiment (context); filings & events (event-risk note); market overlays SPY/QQQ/sector (relative-strength vote). Applies to every watchlist ticker, with no hard-coded tickers.

## New derived metrics needed (serving layer, unit-tested)
EMA 20/50; SMA 10/100/150/200 and the 50/200 and 100/200 crosses; RSI(14); MACD(12,26,9) + signal; Stochastic(14,3,3); ADX(14) with +DI/-DI; Bollinger(20,2) / %B; OBV and 20/50/100-day average volume; support/resistance (pivots or swing highs/lows); relative strength vs the market overlay. The long-term horizon requires ≥ 200 trading days of history.

## Accessibility
- The rating is always a text label, and the bar has text percentages, so nothing relies on red/green alone. The panel respects the up/down palette preference (green/red, red/green, blue/orange) and Colorblind-safe HC.
- Token pairs already meet WCAG AA (see [Themes](Themes)).
- Rows are `button`s with `aria-expanded`. The bar uses `role="img"` with `aria-label="64% of signals bullish, 36% bearish"`. The Method tooltip is keyboard-focusable.
- The as-of timestamp uses a `<time>` element.

## Responsiveness
- ≥ 1024px: five-column row grid, as shown.
- < 768px: each horizon becomes a stacked card (name + pill on one line, then bar, counts and explanation). The detail tables become two-column lists, and the as-of line moves under the title.
- The disclaimer is never hidden or truncated.

## Open questions
1. Should the Short-term row be expanded by default, or should all rows start collapsed?
2. Should fundamentals and news ever vote, or stay context-only as #191 implies?
3. Support/resistance method: classic pivots or recent swing highs/lows?
4. Include the Barchart-style strength/direction readings in v1?
5. Explanations: rule-based template only, or Bedrock wording too (with cost/latency caching)?
6. Agreement rule: what exactly counts as "Low agreement" (e.g. ratings on opposite sides of Neutral)?
7. Should the panel show a "Not enough data" state as a whole when the ticker has under ~20 bars?
