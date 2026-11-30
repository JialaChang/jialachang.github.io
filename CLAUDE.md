# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

Starle Web — a personal portfolio site (`jialachang.github.io`): a Vue 3 + TypeScript single-page app built with Vite and deployed to GitHub Pages by GitHub Actions. Fonts come from Google Fonts; everything else is bundled from npm.

## Commands

```bash
npm ci
npm run dev           # development server
npm run build         # type-check, then build to dist/
npm run preview       # serve the build
npm run lint
npm run format        # format:check to verify only
npm run type-check
npm test              # Vitest
```

## Structure

- `index.html`, `src/main.ts`, `src/App.vue` — single entry point
- `src/router/` — `paths.ts` lists page and legacy URLs; it is shared with the build plugin, so keep it free of Vue and DOM imports. `pageVeil.ts` covers the first load and route changes with the `#veil` element, whose markup and critical CSS are inline in `index.html`; `data-page` changes while the page is covered
- `src/composables/` — shared helpers that clean up on unmount (window events, timers, frame throttling, `usePanZoom` for the poem sheet and the resistance map)
- `src/components/` — shared components (`HomeLink`, `SvgIcon`)
- `src/math/` — pure helpers shared between pages (seeded random numbers, 3D noise, pan-and-zoom camera maths)
- `src/styles/` — `base.css`, `themes.css` (per-page `--ui-*` tokens) and `ui.css` (shared `ui-*` classes)
- `src/features/<page>/` — one folder per page (`home`, `poem`, `threebody`, `resistance`) with its view, components, composables, data and page CSS
  - `home/`: `system/` (pure data and geometry, one planet per page) → `rendering/` (stacked Canvas 2D layers, with the planets in WebGL 2 between them, GLSL in `rendering/gl/shaders/`; the star's corona, streamers and prominences are painted once, `rendering/corona.ts`) → Vue UI
  - `threebody/`: `simulation/` (pure physics and climate) → `story/` (pure civilisation rules and `StoryDirector`) → `rendering/` (three.js, pinned to 0.160.0; GLSL in `rendering/shaders/`, imported with `?raw`, and the far sky's shared noise joined to each shader in `deepSky.ts`) → Vue UI. The planet is a massless test particle and physics is never adjusted for the story: `story/selectUniverse.ts` plays universes ahead and passes over dull ones. Pacing constants live in `story/civilization.ts` and `data/epochs.ts`. Told as a story: `data/narration.ts` holds the story wording and `data/easterEggs.ts` the nods to the novels (check quotations against a source); quotations and exchanges show beside the stage (`components/VoiceLines.vue`), never in the narration line. Each round fades to black, introduces the next civilisation and opens following the planet (`rendering/planetFocus.ts`); a departing fleet is filmed while the world stands still (`rendering/Departure.ts`). Star surfaces, coronas and the far sky are painted once into textures (no per-frame shaders or post-processing, for speed), and clicking a star or its name makes the camera follow it (`rendering/CameraFollow.ts`). A prologue plays once per session. The archive has its own drawer; the observatory (parameter, preset and monitor tabs) appears only after a civilisation succeeds in that session
  - `poem/`: `data/` and `sheet/` (pure layout maths) → components
  - `resistance/`: `model/` (pure game rules: `Game.ts` holds the state, queries and orders and runs the month in `resolveMonth`, while each rule lives in a module of its own that takes the game as an argument, grouped in folders: `battle/` (combat, orders, losses, conquest), `abroad/` (landings and border fronts), `politics/` (attitudes, united front, government, guerrillas), `economy/` (supply, recruitment) and `story/` (events, news, war state, outcome), beside `ai/`; they share the game's seeded `random`, so a change must keep the order of its calls) → `composables/useResistanceGame.ts` (controller) → components (SVG map and panels; `components/` is grouped into `map/`, `panels/`, `cards/` and `overview/`, and `data/` into `map/`, `news/` and `war/`). `ResistanceView` mounts one `GameScreen` per game, so playing again starts everything fresh. The page is exactly one screen: the map fits the space left (`MapSheet` pans and zooms it, and reads taps from `data-province`), only lists scroll, and on phones the side panel is a bottom drawer. The map is styled as a period print, with hatching on occupied land. The player is the government; regional armies (`data/war/factions.ts`) are allies it cannot command. A province has one holder but may keep several friendly factions' troops (`model/Province.ts`: `forces` per faction; `army` speaks of the holder's, and setting `owner` takes the garrison along while `cede` does not). Defenders fight together, land retaken by a friend goes back to its homeland faction, and 新疆, 西藏 and 蒙古 are neutral and closed. Japan starts with 臺灣 and 察哈爾, while 偽滿洲國 holds the northeast and 熱河 with Japanese troops beside its own; 汪偽政權 takes over 南京 and 江蘇 in 1940. Client troops are weaker and send only a part of their force out; Japan lands fleets from the middle of the war on any coast, warning a month ahead, retries a beaten landing, and turns north if 上海 holds; it sends the smallest force that is sure to take a city left inside the land it holds (北平 and 天津 once 河北 falls); from 1940 and 1942, forces beyond the map in 越南 and 緬甸 (`model/abroad/borderFronts.ts`) gather strength and strike at 廣西 and 雲南. One turn is a month from July 1937 (`data/war/calendar.ts`), so turn numbers in events and campaigns count months; holding a capital (南京 → 漢口 → 重慶) to the last turn wins, as does recovering the whole mainland (臺灣 borders nothing and returns with victory); moving to 重慶 hands it and 四川 over from the 川軍 (`CapitalSeat.cedes`). Once Japan holds or outnumbers the province around 南京 or 漢口, the player is asked whether to move the government on in good time (`leaveNanjing`, `leaveHankou`, `Game.leaveCapital`) or stand; the seat is a supply source and where new troops muster, and a government that stood and lost its seat recruits less for half a year. Provinces raise troops by population, and a side's recruitment falls off exponentially with the troops it already has (`levyEase` and `LEVY_SCALE` in `data/war/factions.ts`), so armies do not swell late in the war (Japan's monthly shipments are thinned the same way); and battles (`model/battle/combat.ts`) weigh quality, terrain (`data/map/provinces.ts`) and seeded luck, with the odds shown before an attack. Every side gives its orders for the month at the same time and `Game.resolveMonth` carries them all out at its end (`Order`, `Game.order`; the player's are in `Game.orders`, drawn on the map as arrows and cancelled from the province panel): troops leave first and take no part in the fight at home, armies sent at each other meet in the field, troops sent to friendly land arrive (so reinforcements defend), every province attacked falls to all the troops sent at it (several provinces and armies may attack one together, `assaultInput` in `battle/battleInput.ts`; the resistance attacks at `ASSAULT_STRENGTH` of its strength), and a city with no troops inside land the other side holds goes with the land; fleets land after that, so troops sent to the coast on warning are there to meet them. The computer sides live in `model/ai/` and plan from the month's opening position (`computerOrders`; regional armies strike from wherever they stand in the front and pool their troops against one province; Japan's marching armies leave a few men in each province behind, and a warning of a landing at sea comes as news from `notify` in `story/news.ts`) (Japan follows the campaigns in `data/war/campaigns.ts` and seldom strays beyond them: between campaigns it presses only on ground it has fought over, and beyond it takes only a bare province on its edge). Orders are drawn as grey dashed arrows flowing towards their target (Japan's red-grey, `--plan-line` tokens). The computer sides' orders are drawn one at a time first (`deployments` in the controller) and the month is carried out only after that; `resolveMonth` marks each step's events with the board after it (`GameEvent.board`, `Game.boardState`/`showBoard`), so the controller puts the map back to the month's opening and steps through it, the camera following each step (`MapSheet`'s `focus`), news held back until the telling reaches it, and the date shown as the month being told. `略過` skips both. Once the capital falls the rest of the month's orders are dropped, so the defeat ends the telling, and troops turned back from fallen land are told of. `model/simulate.ts` plays whole games for tests. Japan's quality (`qualityOf`) holds at its peak until 南京, falls through the strategic offensive to October 1938 and more slowly to the Pacific War; its shipments are heavier until then (`JAPAN_SURGE`). Difficulty is judged by playing, with `tools/play` (there is no automatic balance test: the simple players that could be scripted behaved too unlike a person), and tuned in `data/war/factions.ts`. Each visit opens on black with the national flag, a photograph and a line from the 廬山談話 (`components/cards/OpeningCard.vue`). The two governments' attitudes (`data/war/diplomacy.ts`: Japan's resolve scales its reinforcement, landings and appetite for attack, ours scales recruitment; the player takes a posture of resisting or talks, held six months) are in the 外交 tab. Regional armies and 中共 are outside the united front until their trust reaches 50, and never leave it; an army still outside may be drawn over to Japan's client regime. (`data/war/unitedFront.ts`, `model/politics/unitedFront.ts`.) Once in, they and the government may enter each other's land, each keeping command of its own troops. 新疆 turns to the government in 1942. Supply (`model/economy/supply.ts`) flows through friendly land from the government's and the regional armies' sources, but Japan's is carried only by the railways and the navigable Yangtze and Pearl rivers (`data/map/routes.ts`: provinces along each line, with the month it opens and the stations drawn on the map; the wartime lines open as they were finished), and reaches one province beyond a line. The railways and the anchors marking Japan's landing ports (`PORTS`) are drawn only in the supply map view, and the rivers only in the terrain view; `data/map/riverPaths.ts` holds the river outlines from Natural Earth, projected like the relief map; cut off, a side loses strength and men and raises none. 中共 holds no land: its bands (`model/politics/guerrillas.ts`) harass occupied provinces and join government attacks. `data/news/provinceIntros.ts` describes each province's land and people plainly (cities as scenes), with history unlocked by the month; the 省份 tab groups cities first and then the regions, above a clickable locator map. Decisions, civilian news and news the player brings about are in `model/story/events.ts` and `data/news/eventBulletins.ts`, written like the other bulletins and short enough for columns. Space or Esc puts away news but never answers a decision; Ctrl+click moves a whole force. History arrives as news: `data/news/bulletins.ts` holds the wording (check facts against a source) and `model/story/war.ts` what each item changes, including the 花園口 decision. News that presumes a state of the war checks it (`model/story/situation.ts`), not just the month; `components/cards/EventCard.vue` shows it as a period newspaper. Items listed in `data/news/scenes.ts` are first shown in a window over the middle of the page with a photograph, a quotation (check it against a source) and a reply button (`composables/useScene.ts`, `components/cards/SuperEvent.vue`); an item without a `body` ends there, and the others follow as news in a side column that leaves the map usable. 武漢 and 長沙 break when Japan first attacks there. Province names on the map show only on hover or with the 地名 switch (off by default); a selection and its move targets show their provincial capitals instead, and cities are always named. The 總覽 button opens `components/overview/` over the map (factions, provinces, diplomacy, supply, map views from `data/map/mapViews.ts`, charts of `game.history` with the news in `game.chronicle`, and the rules beside the legend, which holds the map credits). Faction introductions are in `data/news/introductions.ts`; colours pair with factions through the `.faction-*` classes in `resistance.css`. The terrain map is `assets/relief-etopo1.webp`, drawn from ETOPO1 and fitted to the map's coordinates (Lambert conformal conic, standard parallels 31.09° and 52.21°, central meridian 104.3°); `data/map/provinces.ts` holds the terrain each province fights with. The scene photographs (`assets/scene-*.webp`) have their tones baked in; on the map, avoid CSS filters and group opacity, which slow redrawing. `data/map/mapData.ts` is adapted from a Wikimedia Commons map (CC BY-SA 4.0); keep the attribution
- `tools/play/` — plays the resistance game by hand, one command at a time, replaying a log of commands (`play.sh`, see its README; `A` gives an order, `X` takes one back, `E` ends the month); it is how a person or an AI agent can judge how hard the game is
- `build/spaEntries.ts` — copies `index.html` to a file per route, legacy URL and `404.html` so deep links work on GitHub Pages

To add a page: add its path to `src/router/paths.ts`, a route in `src/router/index.ts`, a planet in `home/system/starSystem.ts` and a theme in `themes.css`.

## Before committing

Update the documentation in the same commit as the change it describes. Check `CLAUDE.md` (structure, commands, conventions) and `README.md` (commands, project structure, pages, dependencies, credits, screenshots in `docs/`).

## Commit messages

Write commit messages in English, in this format:

```
<type>(<scope>): <short summary of the change>

- <change 1>
- <change 2>
- <change 3>
```

- `type`: `feat`, `fix`, `refactor`, `perf`, `style`, `test`, `docs`, `build`, `ci` or `chore`
- `scope`: the affected area, such as `home`, `poem`, `threebody`, `resistance`, `site` or `repo`
- Summary: imperative mood, no trailing period
- Body: one bullet per notable change, separated from the summary by a blank line

## Code conventions

- Vue components use `<script setup lang="ts">`.
- Keep game rules and physics free of Vue and DOM code so they can be unit tested. Do not make three.js objects reactive.
- Reuse the `ui-*` classes (glass, button, icon button, range, scroll) and `--ui-*` tokens before writing new styles; add colours as theme tokens, not literals in components. Keep shared selectors at single-class specificity so scoped rules can override them.
- Button and range motion lives in `ui.css`: buttons shrink when pressed and do not lift on hover. Tune it per page through the `--ui-ease-release`, `--ui-press-scale` and `--ui-icon-press-scale` tokens, and keep movement off under `prefers-reduced-motion`.
- Prefer scoped styles. Page-wide rules go in the page's CSS file and must be guarded by `[data-page='<route name>']`, because every page shares one document.
- Anything registered on `window` or scheduled with a timer or animation frame must be released on unmount.

## Comments

- Write comments in English.
- Explain why, not what. Remove comments that restate the code.
- No decorative banner comments.

## Interface text

User-facing text is Traditional Chinese (`zh-TW`). Page titles follow `Starle Web — <頁面名稱>` (set through route `meta.title`).
