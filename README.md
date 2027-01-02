# The White Whale versus Old Thunder

A literary coordinate game inspired by the final chase in Moby-Dick. Choose Moby Dick or Captain Ahab and follow clues across a maritime chart.

**HTML · CSS · JavaScript**

[Visit the website](https://samobrienolinger.github.io/the-white-whale-vs-old-thunder/) · [Getting started](#getting-started) · [Data model](#entity-relationship-diagram) · [Repository guide](#repository-guide) · [Checks](#checks-and-review) · [Credits](#credits-and-reuse)

<img src="assets/images/IMG_0954.jpeg" alt="The Pequod above Moby Dick in a stormy sea" width="880">

## What you can explore

- Two playable roles with distinct narratives and outcomes.
- A 7 × 7 chart, five chances and two hits needed to win.
- Directional and proximity clues after misses, with a visual compass indicating the latest bearing.
- A Chase record for Moby Dick and Captain’s log for Ahab, recording each attempt and its clue.
- Optional guided first-chase prompts to help new players learn the chart.
- Clearer landing instructions, illustrated strike feedback and winner/loser result summaries.
- [Preview the six illustrated scenes](animations.html) or watch them during either mode. The moving sea can be paused, and reduced motion skips the cutscenes.
- A book-inspired title screen, with the original illustration on weathered paper, fine printed rules and an adjacent choice panel that stacks on phones.
- Keyboard board navigation, accessible live status feedback, reduced-motion support and replay.

## Three-day campaign (optional)

Open `campaign.html` from the title screen for four difficulty settings, role-specific clues, weather, revealed targets, an optional synthetic ambience toggle, and local personal bests. Classic chase retains its original rules and now reveals the target in its result dialog. Campaign victory means winning at least two of three encounters. Difficulty settings are experimental.

## Life Literacy

The [Life Literacy companion](life-literacy.html) connects the novel with the history and economics of whaling, crew and family life, sperm whale biology, communication and marine ecology. Each chapter links to its sources. The pay calculator uses historical fractions with hypothetical proceeds. The listening exercise uses synthetic clicks and a visual representation of each rhythm. No microphone or external service is needed.

## Using the project

1. Choose Moby Dick or Captain Ahab, then select **Begin the Chase**.
2. Choose coordinates from A1 to G7.
3. Follow the **compass bearing** after a miss; use the **Chase record** as Moby Dick or **Captain’s log** as Ahab to review earlier attempts.
4. Land two hits within five chances, then replay or change sides.

Select **Guide my first chase** on the title screen if you want short hints while playing. The guide is optional and does not change the game rules.

## Terminology for each role

| Gameplay element | Moby Dick | Captain Ahab |
| --- | --- | --- |
| Status area | Beneath the waves | The quarter-deck |
| Attempt history | Chase record | Captain’s log |
| Opponent named in hints | The Pequod | Moby Dick |
| Action | Ram the Pequod | Cast a harpoon |
| Successful strikes | Hull strikes | Harpoon strikes |
| Damage counter | Hull damage | Moby Dick’s wounds |

Shared controls use “chase” and “side”. The character-specific text in `role-copy.js` supplies labels, compass clues, guided prompts, accessible descriptions and result summaries. Replays and side changes refresh these labels along with the game state.

## Entity relationship diagram

A hunt assigns one playable role and one hidden target. Playing as Moby Dick means targeting the Pequod, and playing as Ahab means targeting the white whale. The target occupies five contiguous cells on the 7 × 7 chart. The game keeps up to five unique attempted coordinates in memory and ends in victory on the second hit. [Hunt engine](game-engine.js) · [Role definitions and terminology](role-copy.js)

[![Each hunt is played as one role, has one hidden five-cell target, and records up to five distinct guesses.](docs/diagrams/hunt-roles-hidden-target-and-guesses.svg)](docs/diagrams/hunt-roles-hidden-target-and-guesses.svg)

## Getting started

Requires Git, a browser and a local HTTP server. Python 3 provides one without installing application packages.

```bash
git clone https://github.com/SamOBrienOlinger/the-white-whale-vs-old-thunder.git
cd the-white-whale-vs-old-thunder
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://localhost:8000). Serve the repository over HTTP so module imports, relative assets and page links resolve correctly.

The repository also provides a development-server script. Install its development dependencies with `npm install`, then run `npm run dev`.

## Repository guide

| Path | Purpose |
| --- | --- |
| [index.html](index.html) | Primary browser entry point |
| [assets/](assets/) | Project styles, scripts, data and imagery |
| [test/](test/) | Automated test source |
| [e2e/](e2e/) | Browser journey tests |
| [game-engine.js](game-engine.js) | Game rules and state transitions |
| [role-copy.js](role-copy.js) | Shared character terminology and narrative text |
| [script.js](script.js) | Page interaction and state rendering |
| [styles.css](styles.css) | Page layout and visual styling |
| [landing.css](landing.css) | Responsive antique-book title screen |
| [.github/workflows/](.github/workflows/) | Build, test or deployment workflows |
| [package.json](package.json) | Package dependencies and available commands |

## Checks and review

Use Node.js and npm for the package commands below. Install the package dependencies first when the command uses a local build or test tool.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the existing test suite |
| `npm run test:e2e` | Run browser journey tests |

Before browser checks, run `npx playwright install --with-deps chromium firefox webkit`. The suite covers Chromium, Firefox and WebKit, portrait and landscape layouts, 320px to desktop widths, 200% text, the compass and both characters’ attempt histories, result-timer cancellation and reduced-motion feedback. On narrow screens, the sea chart scrolls independently to keep its 44px targets usable.

For a manual review, follow the main user journey, check keyboard navigation and narrow-screen layouts, and inspect the browser console for missing assets or failed requests.

Supporting notes: [design-qa.md](design-qa.md).

Generate fresh results from the revision you are working on; historical test reports describe earlier runs.

## Deployment

A GitHub Pages site is configured for this repository. Its published URL is linked at the top of this README.

## Credits and reuse

Design decisions, original feature notes, historical testing evidence and detailed acknowledgements remain available in the preserved project record:

- [README.md · original project record](https://github.com/SamOBrienOlinger/the-white-whale-vs-old-thunder/blob/a3f3aeea8c46d8a6660772ab9221d3dc21ced4b4/README.md)

- The game is an unofficial creative interpretation of Herman Melville's public-domain novel [*Moby-Dick; or, The Whale*](https://en.wikipedia.org/wiki/Moby-Dick).
- Character background: [Captain Ahab](https://en.wikipedia.org/wiki/Captain_Ahab).
- Pequod design reference: [ship artwork by Lars Platoon on Instagram](https://www.instagram.com/p/DSiOfq8jwdM/?igsi=cGFmcmR4bmg3MHBk).
- Additional Moby Dick and Pequod visual reference: [Moby Dick Large on Storenvy](https://www.storenvy.com/products/17731562-moby-dick-large).
- Moby Dick victory illustration (`assets/images/moby-victory.jpeg`): user-provided image from [White Whale / Herman Melville / Moby Dick on Etsy](https://www.etsy.com/uk/listing/157550948/white-whale-herman-melville-moby-dick?ref=share_v4_lx). Displayed when Moby Dick wins, including when Captain Ahab loses.
- Captain Ahab victory illustration (`assets/images/ahab-victory.png`): user-provided image from [Captain Ahab (Ahab Ceeley) on Comic Book Religion](http://www.comicbookreligion.com/?c=29046&Captain_Ahab_Ahab_Ceeley). Displayed when Captain Ahab wins, including when Moby Dick loses.
- Several interface illustrations and role icons were generated or refined with OpenAI image tools from user-approved visual references.
- The [Captain Ahab button portrait](assets/images/role-icon-ahab-engraved.webp) is an original, AI-generated sepia engraving created on 1 November 2026. Its [generation prompt and asset details](docs/landing-design.md#captain-ahab-button-portrait) are recorded with the landing-page design notes.
- The [Moby Dick button icon](assets/images/role-icon-moby-engraved.webp) was redrawn on 1 November 2026 in the same sepia engraving style, using the Ahab portrait as its style reference. Its [generation prompts and asset details](docs/landing-design.md#moby-dick-button-engraving) are recorded with the landing-page design notes.
- The decorative [antique book leaf](assets/images/antique-book-leaf.webp) was created with OpenAI's built-in image generator on 1 November 2026. It surrounds the existing hero artwork without replacing or cropping it. See the [design notes and generation prompt](docs/landing-design.md). Book-history references informed the treatment; no reference photograph was copied into the site.
- Faded decorative paragraphs behind the hero use [Old Standard TT](https://ctan.org/pkg/oldstandard), a revival of late nineteenth-century book typography. Its letter outlines are included in the vector background, with the source font retained under the [SIL Open Font License](assets/fonts/old-standard-tt/OFL.txt). The decorative prose is original text for this interface, not a quotation from Melville.

This project is not affiliated with the creators, publishers or sellers linked above. Referenced third-party material remains subject to its original owner's terms.

Reuse terms are recorded in [LICENSE](LICENSE). Third-party assets and dependencies retain their own terms.

## Support

Repository maintained in [Sam O’Brien-Olinger’s GitHub account](https://github.com/SamOBrienOlinger). For a problem or suggested improvement, [open an issue](https://github.com/SamOBrienOlinger/the-white-whale-vs-old-thunder/issues) with the affected page or command, steps to reproduce, and expected behaviour.

[Back to top](#the-white-whale-versus-old-thunder)

