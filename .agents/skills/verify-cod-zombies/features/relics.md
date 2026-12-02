# Cursed relics

Cursed relic guides list relics, filter them by map and type, and open one relic's unlock steps. Guides have section navigation, image viewers, contextual tooltips, sharing, and adjacent relics.

## Sub-features

- `relics-open` opens the listing from the desktop header.
- `relics-filter-special` applies the Special type filter, writes `?type=["special"]`, and lists Mister Peeks Mayhem.
- `relics-filter-type` applies Grim together with Special, then leaves Grim selected and shows that chip.
- `relics-open-guide` opens the Lawyer's Pen guide.

## How to get to it (user POV)

- Choose `Relics` in the desktop header.
- On the home page, choose `View All` in the Cursed Relics section. The listing heading is also `Cursed Relics`. The breadcrumb link says `Relics`.
- Choose a relic preview card on home to open its guide directly.
- Below the `lg` breakpoint, choose `Toggle Nav`, then `Relics`.
- Choose `Search` and pick a relic under a `<map> Relics` group.
- Open `/relics` or a shared filter URL such as `/relics?type=["grim"]`.
- Use a guide's Relics breadcrumb to return to the listing, or the relic title beside a left or right arrow to open an adjacent guide.
- Follow a relic link in guide content.

## Driving it with codz-verify

Preconditions:

- Doctor reports `healthy=yes` for this `VERIFY_RUN_ID`.
- Run `.agents/skills/verify-cod-zombies/scripts/codz-verify drive relics`. The command performs the bullets below in order from the home page at 1280×900.

- **Header nav.** The command runs `page.getByRole("link", { name: "Go to Relics page" }).click()`. The heading `Cursed Relics` is visible. Screenshot `01-listing.png`.
- **Special type filter.** Click the combobox named `Filter: Map, Type`, then `[data-slot="combobox-item"]` with exact text `Special`. A chip named `Special` is visible, the URL `type` param is `["special"]`, `View Guide for the Mister Peeks Mayhem relic` is visible, and the Grim card `View Guide for the Wrestling Belt relic` is not listed. Screenshot `02-special.png` and ARIA snapshot `02-special.aria.txt`.
- **Grim with Special.** Click `Grim` in the same combobox. The URL `type` param is a JSON array containing `grim` and `special`. The Mister Peeks Mayhem and Lawyer's Pen cards are both listed. Screenshot `03-combined.png`. Click `Special` again to clear it. A chip named `Grim` is visible and the URL `type` param is `["grim"]`. The Mister Peeks Mayhem card is gone.
- **Open the guide.** The command runs `page.getByRole("link", { name: "View Guide for the Lawyer's Pen relic" }).click()`. The URL is `/relics/black-ops-7/lawyers-pen` and the heading is `Lawyer's Pen`. Screenshot `04-guide.png` and ARIA snapshot `04-guide.aria.txt`.

## Gotchas

- The home section title and the listing H2 are both `Cursed Relics`. The header link and breadcrumb say `Relics`. The URL changes before the listing renders, so the drive waits until the home heading is gone.
- The filter click waits until the combobox input is hydrated. A click on the server-rendered input does not open the list.
- Lawyer's Pen is on Ashes of the Damned, and the route game id is `black-ops-7`.
- Adjacent relic links are named after the relic title alone. Lawyer's Pen sorts last, so its guide has one: `Dragon Wings`.
- Relic link names include `the` and `relic`: `View Guide for the Lawyer's Pen relic`.
- Sort options are discovery date, type, and unlock time (`Newest Discovered` is the default trigger text). This drive does not change sort.
- The Special type option is the relic type label. Mister Peeks Mayhem is the relic that filter lists.
- Mister Peeks Mayhem is also on page 1 of the unfiltered list, so its card alone does not prove the Special filter.
- Choosing Special again while Grim is also selected removes only Special. The type param stays a JSON array.
- Listings show 12 cards per page. Values within a group use OR; map and type groups combine with AND. Filter changes reset the page, while sorting preserves it. Chips can remove values; conflicting filters show an empty result.
- Home, mobile, search, shared URLs, pagination, sorting, and guide controls are not exercised by this drive. Shared contents and image components have a representative drive in [Main quest guides](./main-quests.md).
- Mister Peeks Mayhem at `/relics/black-ops-7/mister-peeks-mayhem` uses image carousels with the `Image carousel` dialog. The relic drive checks its listing link; it does not open that guide.
- A guide URL with the wrong game id answers 308 and redirects to the right one. `/relics/black-ops-6/lawyers-pen` lands on `/relics/black-ops-7/lawyers-pen`.
