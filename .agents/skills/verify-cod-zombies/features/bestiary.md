# Bestiary

The bestiary lists zombie types, filters them by type, game, map, or weakness, and opens one zombie's detail page. Details include appearances, speed, weaknesses, attacks, spawn behavior, and combat strategy.

## Sub-features

- `bestiary-open` opens the listing from the desktop header.
- `bestiary-filter-boss` applies the Boss type filter and shows that chip.
- `bestiary-sort-oldest` switches the listing to Oldest so Avogadro is on the first page.
- `bestiary-open-detail` opens the Avogadro detail page.
- `bestiary-weaknesses-by-game` opens Hellhound from search and shows its weaknesses grouped by game.

## How to get to it (user POV)

- Choose `Bestiary` in the desktop header.
- On the home page, choose `View All` in the Bestiary section.
- Choose a bestiary preview card on home to open details directly.
- Below the `lg` breakpoint, choose `Toggle Nav`, then `Bestiary`.
- Choose `Search` and pick an entry under the `Zombies` group.
- Open `/bestiary` or a shared filter URL such as `/bestiary?type=["boss"]&sort=oldest`.
- Open a zombie tooltip in a guide or in another zombie's details and choose `View Zombie Details`.
- Use a detail page's Bestiary breadcrumb or Previous Zombie or Next Zombie card.

## Driving it with codz-verify

Preconditions:

- Doctor reports `healthy=yes` for this `VERIFY_RUN_ID`.
- Run `.agents/skills/verify-cod-zombies/scripts/codz-verify drive bestiary`. The command performs the bullets below in order from the home page at 1280×900.

- **Header nav.** The command runs `page.getByRole("link", { name: "Go to Bestiary page" }).click()`. The heading `Bestiary` is visible. Screenshot `01-listing.png`.
- **Boss filter.** Click the combobox named `Filter: Type, Game, Map, or Weakness`, then `[data-slot="combobox-item"]` with exact text `Boss`. A chip named `Boss` is visible and the URL matches `type=.*boss`. The click waits until the combobox input is hydrated.
- **Oldest sort.** Open the select whose trigger text is `Latest` via `[data-slot="select-trigger"]` and choose `[data-slot="select-item"]` text `Oldest`. The URL matches `sort=.*oldest`, the first card is `View details for Avogadro`, and `View details for Zombie` is not listed. Screenshot `02-filtered.png`.
- **Open a detail page.** The command runs `page.getByRole("link", { name: "View details for Avogadro" }).click()`. The URL is `/bestiary/avogadro`. The headings `Attacks`, `Spawn Behavior`, and `Combat Strategy`, plus the strategy text `EMP Grenade`, are visible. The attack names, in order, are `Ground Slam`, `Lightning Bolts`, and `Charge`. `Zombie could not be found` is absent. Screenshot `03-detail.png` and ARIA snapshot `03-detail.aria.txt`.
- **Weaknesses by game.** Choose `Search`, fill `Search quests, relics, zombies, maps` with `Hellhound`, and choose that exact option. The URL is `/bestiary/hellhound`. Under `Elemental Weaknesses`, the group `World at War, Black Ops 1, Black Ops 2, Black Ops 3, Black Ops 4` says `No elemental weaknesses`, and the group `Black Ops Cold War, Black Ops 7` says `Cryo Freeze`. Screenshot `04-weaknesses-by-game.png` and ARIA snapshot `04-weaknesses-by-game.aria.txt`.

## Gotchas

- Home also has the exact heading `Bestiary`. The drive waits until the home heading is gone before `01-listing.png`.
- Weaknesses show game labels only when they differ by game. Other zombies show one unlabeled list. A zombie tooltip shows the weaknesses for its `game` prop, or for its first listed game when that prop is missing, without labels.
- Detail titles are card text, not an H1 named with `getByRole("heading")` alone. A not-found page can also print the requested name. Assert populated detail sections and strategy content as well as the URL.
- Default sort is Latest and the page size is 12. Avogadro is the oldest boss, so that sort places it off the first page. The drive switches to Oldest before the link click. Do not open a newer boss on page 1 and call this entry verified.
- Avogadro is also on page 1 of the unfiltered Oldest list, which starts with Zombie. The Boss filter is proved by Avogadro being first.
- The base enemy link is `View details for Zombie`, which is a different page (`/bestiary/zombie`).
- An unknown id such as `/bestiary/not-a-zombie` shows the heading `Zombie could not be found`. That is the not-found state, not a successful detail view.
- Filters use OR within a group and AND between groups. A weakness must apply in one of the selected games: `weakness=["cryo-freeze"]&game=["black-ops-3"]` lists nothing, while `black-ops-cold-war` lists Hellhound. Filter changes reset the page, while sorting preserves it. The base Zombie matches every game and map filter. Other sorts use type and speed.
- This drive opens Hellhound through search. It does not exercise home, mobile, tooltips, shared URLs, combined filters, pagination, sharing, generated share images, weakness tooltips, or adjacent navigation.
