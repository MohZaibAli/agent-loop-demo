# Design and motion skills for this repo

Installed from the open agent-skills ecosystem (skills.sh leaderboard, December 2026). Each folder is a
`SKILL.md` Claude Code loads automatically. Installed by copying from GitHub because `npx skills` is not
available in the cloud sandbox; update by re-fetching the same paths.

| Skill | Source (MIT) | Use when |
|---|---|---|
| web-design-guidelines | vercel-labs/agent-skills (957K installs) | Reviewing any page or component for accessibility, focus, contrast, layout and UX rules. Run before shipping UI. |
| emil-design-eng | emilkowalski/skills (519K) | Building or polishing a component's interactions: press/hover states, popover origin, tooltip timing, transitions. |
| find-animation-opportunities | emilkowalski/skills | Deciding where motion would help on a page, before adding any. |
| animate | emilkowalski/skills | Implementing a specific animation (web). |
| choreograph | emilkowalski/skills | Orchestrating a multi-element sequence, like a page-load or a status timeline. |
| improve-animations / review-animations | emilkowalski/skills | Auditing and fixing existing motion against the rule catalog in `review-animations/STANDARDS.md`. |
| animation-performance | emilkowalski/skills | Jank, dropped frames, compositor-only properties. |
| fix-layout-shift | emilkowalski/skills | CLS problems; ships `scripts/shifts.cjs` for measuring with Playwright. |
| animation-vocabulary | emilkowalski/skills | Shared terms for easing, springs and durations when discussing motion. |

## Finding things online

| Skill | Source | Use when |
|---|---|---|
| find-online | Written here, from the search for voices on December 30, 2026 | Anything has to be found, compared or sourced on the internet: tools, models, data, services, prices, "is this allowed for business". |

Not installed, on purpose: `leonxlnx/taste-skill` (needs its own Node scripts and a Stop hook) and
`pbakaus/impeccable` (needs the `npx impeccable` launcher). Both are strong; add them from a machine with Node.

## UI surfaces in this repo (outbound-ai)

| Surface | File(s) | What it is for |
|---|---|---|
| Marketing page | `outbound-ai/api/static/landing.html` | Sell Outreach. Hero runs the live widget with a stopwatch. |
| Embedded widget | `outbound-ai/api/static/outreach.js` | Lives on customers' sites. Button, status strip, Outreach mark. Must look good inside any host CSS. |
| Demo tenant site | `outbound-ai/api/static/demo-site.html` | A believable customer contact page for demos and E2E. |
| Outreach workbench | `outbound-ai/api/static/outreach.html`, `outreach.css`, `workbench.js` | Tenant setup, plain-English flow editor, SVG flowchart, test mode, leads inbox with live trace. |
| Voice Flow workbench | `outbound-ai/api/static/index.html`, `app.css`, `app.js` | The Sheets to SMS to call pipeline trace, parallel lanes, instrumentation. |
| Shared design system | `outbound-ai/api/static/app.css` `:root`, `fonts.css` | Ink / ring-green / amber tokens, Bricolage Grotesque + JetBrains Mono self-hosted. Both workbenches use it; the marketing page carries the same tokens inline. |

## Brand and campaign (marketing)

| Surface | File(s) | What it is for |
|---|---|---|
| Logos | `marketing/logos/` | `final/` is the finished logo, The Switch, with its one-page sheet. The rest are the directions it came from. |
| 3D films and stills | `marketing/studio/` | HyperFrames and three.js. One shared night desk, 4 logo films, 12 weekly films, 12 stills. |
| Campaign page | `marketing/campaign/page/index.html` | Twelve weeks: watch, copy the words, post. |
