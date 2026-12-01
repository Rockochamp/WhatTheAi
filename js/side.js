// Two versions of one title, next to each other.
//
// /side-by-side.html?left=<title/edition>&right=<title/edition> opens two
// editions of the same game or app in two frames, each under a small header
// that says whose it is and lets another version take its place. The page
// generator (scripts/build-guides.py) writes every title and its versions
// into the page (#whattheai-titles) and links here from each guide, on a
// screen wide enough for two.
//
// A frame holds the edition as it is, with its own sign and line-up. Moving
// to another version inside a frame is followed here, and a link that leads
// out of the title takes the whole page along.

export const PAGE = "/side-by-side.html";

/** Every title with its versions, as the generator wrote them, or an empty list. */
export function readTitles(doc = document) {
  try {
    const titles = JSON.parse(doc.getElementById("whattheai-titles")?.textContent ?? "[]");
    return Array.isArray(titles) ? titles.filter((title) => Array.isArray(title?.versions) && title.versions.length > 1) : [];
  } catch {
    return [];
  }
}

/**
 * What an address asks for: { title, left, right }, two different versions
 * of one title, or null where it names none. A right side that is missing,
 * the same or from another title gives way to the title's next version.
 */
export function choose(titles, search) {
  const query = new URLSearchParams(search);
  const title = titles.find((entry) => entry.versions.some((version) => version.key === query.get("left")));
  if (!title) return null;
  const left = title.versions.find((version) => version.key === query.get("left"));
  const right = title.versions.find((version) => version.key === query.get("right") && version !== left) ?? title.versions.find((version) => version !== left);
  return { title, left, right };
}

/** The address of a pair. */
export const address = (left, right) => `${PAGE}?left=${left.key}&right=${right.key}`;

/** Two frames need this much room. The stylesheet draws the line at the same width. */
const WIDE = "(min-width: 900px)";

function start() {
  const titles = readTitles();
  const chosen = choose(titles, location.search);
  const place = document.querySelector("[data-side]");
  if (!chosen || !place) return;
  const { title } = chosen;
  const sides = { left: chosen.left, right: chosen.right };
  const panes = Object.fromEntries(
    [...place.querySelectorAll("[data-pane]")].map((pane) => [pane.dataset.pane, { pane, select: pane.querySelector("select"), frame: pane.querySelector("iframe"), alone: pane.querySelector("[data-alone]") }]),
  );
  const other = (side) => (side === "left" ? "right" : "left");
  const wide = matchMedia(WIDE);
  /** On a narrow screen the frames stay empty: two games nobody sees should not load. */
  const shown = { left: null, right: null };

  /** Writes what both sides show into their headers and into the address. Frames are only loaded where `load` names a side. */
  const show = (load = []) => {
    for (const side of ["left", "right"]) {
      const { select, frame, alone } = panes[side];
      select.replaceChildren(
        ...title.versions.map((version) => Object.assign(document.createElement("option"), { value: version.key, textContent: version.model, selected: version === sides[side], disabled: version === sides[other(side)] })),
      );
      alone.href = sides[side].path;
      frame.title = `${title.name} by ${sides[side].model}`;
      if (load.includes(side)) shown[side] = null;
      if (wide.matches && shown[side] !== sides[side]) {
        shown[side] = sides[side];
        if (load.includes(side) || !frame.getAttribute("src")) frame.src = sides[side].path;
      }
      // Where there is no room for two, each can be opened on its own.
      for (const link of document.querySelectorAll(`[data-alone-${side}]`)) Object.assign(link, { href: sides[side].path, textContent: sides[side].model });
    }
    for (const place of document.querySelectorAll("[data-side-alone]")) place.hidden = false;
    history.replaceState(null, "", address(sides.left, sides.right));
  };

  for (const side of ["left", "right"]) {
    const { select, frame } = panes[side];
    select.addEventListener("change", () => {
      const version = title.versions.find((entry) => entry.key === select.value);
      if (!version || version === sides[other(side)]) return show();
      sides[side] = version;
      show([side]);
    });
    // The edition's own line-up can lead to another version, and its sign out of the title.
    frame.addEventListener("load", () => {
      let at;
      try {
        at = frame.contentWindow.location;
        if (at.href === "about:blank") return;
      } catch {
        return; // It left the site. The frame's own business.
      }
      const version = title.versions.find((entry) => entry.path === at.pathname);
      if (!version) return location.assign(at.href);
      if (version === sides[side]) return;
      if (version === sides[other(side)]) sides[other(side)] = sides[side]; // they changed places
      sides[side] = shown[side] = version;
      show([other(side)].filter((name) => shown[name] !== sides[name]));
    });
  }
  wide.addEventListener("change", () => show());
  document.querySelector("[data-swap]")?.addEventListener("click", () => {
    [sides.left, sides.right] = [sides.right, sides.left];
    show(["left", "right"]);
  });

  place.style.setProperty("--c", title.color);
  place.style.setProperty("--on-c", title.on);
  for (const heading of document.querySelectorAll("[data-side-title]")) heading.textContent = `${title.name}, side by side`;
  for (const link of document.querySelectorAll("[data-side-guide]")) link.href = title.hub;
  document.title = `${title.name}, side by side | What the Ai`;
  document.documentElement.classList.add("side-on");
  place.hidden = false;
  show(["left", "right"]);
}

if (typeof document !== "undefined") start();
