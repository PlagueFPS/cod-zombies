# Main quest guides

Main quest guides list map walkthroughs, narrow that list by game, difficulty, completion time, and sort order, and open a single map's guide. Guides have section navigation, images, contextual tooltips, and map-specific puzzle tools.

## Sub-features

- `main-quests-open-nav` opens the listing from the desktop header.
- `main-quests-open-home` opens the listing from the home section's View All link.
- `main-quests-open-mobile` opens the listing from the mobile navigation drawer.
- `main-quests-open-search` opens the Totenreich guide from header search.
- `main-quests-filter-sort` keeps a Black Ops 7 filter and Oldest sort in the URL and on the chip.
- `main-quests-open-guide` opens the Totenreich guide from the filtered listing.
- `main-quests-pagination` opens page 2 and checks that a filter change returns to page 1.
- `main-quests-guide-contents` jumps to a guide section and collapses and expands the contents.
- `main-quests-carousel` browses enlarged images and retains the selected slide and focus on dismissal.
- `main-quests-image` enlarges a standalone image independently of the carousel.
- `main-quests-disk-tool` solves and resets the Beast from Beyond floppy-disk order.
- `main-quests-pillar-solver` solves and resets the Frozen Dawn lightning pillars.

## How to get to it (user POV)

- Choose `Main Quests` in the desktop header.
- On the home page, choose `View All` in the Main Quests section.
- Choose a main-quest preview card on home to open its guide directly.
- Below the `lg` breakpoint, choose `Toggle Nav`, then `Main Quests`.
- Choose `Search` in the header (or press `Mod+K`), type a quest name, and choose that quest.
- Open a shared listing URL such as `/main-quests?game=["black-ops-7"]&sort=oldest`.
- From a guide, use the game breadcrumb to open a filtered listing, or a Previous Map or Next Map card to open an adjacent guide.
- Follow a main-quest link in another guide or bestiary strategy.

## Driving it with codz-verify

Preconditions:

- Doctor reports `healthy=yes` for this `VERIFY_RUN_ID`.
- Viewport for the desktop steps is 1280×900. The mobile step resizes to 390×844 and restores 1280×900.
- Run `.agents/skills/verify-cod-zombies/scripts/codz-verify drive main-quests`. The command performs the bullets below in order.

- **Header nav.** From home, choose Main Quests. The command runs `page.getByRole("link", { name: "Go to Main Quests page" }).click()`. The heading `Main Quests` is visible. Screenshot `02-main-quests-nav.png`.
- **Home View All.** Return with `page.getByRole("link", { name: "Go to Home Page" }).first().click()`, then click `View All` on the parent of the heading `Main Quests`. The heading `Main Quests` is visible again.
- **Mobile nav.** From home at 390×844, the command runs `page.getByRole("button", { name: "Toggle Nav" }).click()` and then `page.getByRole("dialog").getByRole("button", { name: "Main Quests", exact: true }).click()`. The heading `Main Quests` is visible and that menu button is gone. Screenshot `03-main-quests-mobile.png`.
- **Search.** From home, the command runs `page.getByRole("button", { name: /^Search/ }).click()`, fills the placeholder `Search quests, relics, zombies, maps` with `Totenreich`, and clicks `page.getByRole("option", { name: "Totenreich", exact: true })`. It waits until the home heading is gone, then until the URL matches `/main-quests/black-ops-7/totenreich` and the guide heading is `Totenreich`. Screenshot `04-search-totenreich.png`.
- **Pagination, filter, and sort.** Open the listing again with `Go to Main Quests page`. The command waits until the `Next` button is hydrated, then clicks it. The URL has `page=2`, `Page 2` has `aria-current="page"`, and the first card title differs from page 1. Choose `Black Ops 7` in the combobox named `Filter: Game, Difficulty, Completion Time`. A chip named `Black Ops 7` is visible, the URL matches `game=.*black-ops-7`, `page` disappears, and `Page 1` is current again. The Totenreich card is listed and the Reckoning card is not. Choose `Oldest` through the select whose trigger says `Latest`. The URL matches `sort=.*oldest` and the first card title is `Ashes of the Damned`. Screenshot `05-filtered.png`.
- **Open the guide.** Click the Totenreich listing card. The URL matches `/main-quests/black-ops-7/totenreich`, the heading is `Totenreich`, and the document title contains `Totenreich Main Quest`. Screenshot `06-guide.png` and ARIA snapshot `06-guide.aria.txt`.
- **Guide contents.** Click the link `Step 2: Obtain the Wunderbarrage Controller` inside `page.locator("aside")`. Its heading enters the viewport and the URL ends in `#step-2-obtain-the-wunderbarrage-controller`. Click the `On this page` button to collapse, then expand, and check `aria-expanded`.
- **Expanded carousel.** In the first `[data-slot="carousel"]`, wait for `Next slide` to be enabled and click it. `Slide 2 of 4` becomes current. Click the caption button `Dry Dock - behind the boat in the bottom right corner`. In the dialog `Image carousel`, click `Next slide`. `Slide 3 of 4` becomes current and the War Factory image is in the viewport. Press Escape. The inline carousel remains on slide 3 and that image button has focus. Screenshots `07-inline-carousel.png` and `08-expanded-carousel.png`, plus `08-expanded-carousel.aria.txt`.
- **Standalone image.** Click `Crane Button`. The dialog with that name contains one image and no `Next slide` button. Click the dialog image to close it. Screenshot `09-standalone-image.png`.
- **Disk tool.** Search for `The Beast from Beyond` and choose that exact option. The URL is `/main-quests/infinite-warfare/the-beast-from-beyond`. In the group `Disk symbols`, choose `Skewed plus`, `Three slashes`, `Wings and diamond`, and `Lambda`, in that order. The result says `Insert the disks from left to right.` and lists `Three slashes`, `Wings and diamond`, `Lambda`, `Skewed plus`. Unselected symbols have `aria-disabled="true"`. Click `Reset`; no symbol remains pressed and the result disappears. Screenshots `10-disk-puzzle-before.png` and `11-disk-puzzle-order.png`, plus `11-disk-puzzle-order.aria.txt`.
- **Pillar solver.** Search for `The Frozen Dawn` and choose that exact option. The URL is `/main-quests/wwii/the-frozen-dawn`. The group `Pillar blocks` starts with `Block A, facing front`, and the card says `Set the blocks to their in-game facings.` Click `Block A, facing front`; it becomes `Block A, facing right`. The solution lists `Shoot B3×`, `Shoot C2×`, and `Shoot D1×`. Click `Reset`; block A faces front again and `Copy shot counts` disappears. Screenshots `12-pillar-solver-before.png` and `13-pillar-solver-shots.png`, plus `13-pillar-solver-shots.aria.txt`.
- **Proof.** `steps.log` lists each `entry=` line before the matching `url=` line. `01-home.png` shows the home heading before the first navigation.

## Gotchas

- Home also has the exact heading `Main Quests`, and the URL changes before the listing renders. Neither one alone proves the listing is open. The drive waits until the home heading is gone.
- Header links with `Go to … page` are hidden below the `lg` breakpoint. Mobile items show the route title (`Main Quests`) and are anchors with `role="button"`, so `getByRole("link")` does not match them.
- Header buttons can appear before hydration. The drive waits for React to attach before its first navigation.
- The listing `Next` button is in the server HTML before its click handler attaches. The drive waits until that button is hydrated.
- The search button's accessible name includes the shortcut (`Search Ctrl+K` or `Search ⌘K`). Match it with `/^Search/`.
- Several `View All` links exist on the home page. Click the `View All` that is a sibling of the `Main Quests` heading.
- `Totenreich` search has one exact option for the main quest. `Totenreich Interactive Map` is a different option and opens `/maps/totenreich`.
- The home Interactive Maps preview renders `Totenreich` as an `h3`. After a search from home, wait until `Unlock the Secrets of` is gone before accepting the guide heading.
- Listing card links have no `aria-label`. Find a card by its title inside `article`.
- Totenreich is also on page 1 of the unfiltered Latest list, so its card does not prove the Black Ops 7 filter. Filter chips, the sort trigger, and the current page come from search params, and the address bar changes before the cards.
- Multi-value filters are JSON arrays in the query string (`game=["black-ops-7"]`). Sort is a plain token (`sort=oldest`).
- Filter suggestions are `[data-slot="combobox-item"]`. Click the combobox whose name is the placeholder, including the `Filter: ` prefix. Wait until that input is hydrated.
- Guides whose map state is `Coming Soon` are omitted from search and return not-found on a direct URL. The current catalog has no Coming Soon main quest.
- Listings show 12 cards per page. Filters use OR within a group and AND between groups. Filter changes reset the page, while sort changes preserve it.
- The drive samples shared guide components on Totenreich, the disk tool on The Beast from Beyond, and the pillar solver on The Frozen Dawn. It does not exercise every guide, other puzzle tools, sharing, tooltips, or every entry point.
- Other puzzle tools: Statue Solver (`/main-quests/wwii/the-shadowed-throne`), radio and chemical codes (`/main-quests/infinite-warfare/attack-of-the-radioactive-thing`), Valve Pressure Solver (`/main-quests/black-ops-3/gorod-krovi`), Scroll Puzzle Solver (`/main-quests/black-ops-7/kowakujo`), and Dravakar Phrase Solver (`/main-quests/black-ops-7/rex-infernus`).
- Standalone image enlargement is disabled below 640px.
- A guide URL with the wrong game id answers 308 and redirects to the right one, keeping search and hash.
