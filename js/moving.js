// The moving pictures: three seconds of an edition being played, in place of its still picture.
//
// A picture that has one says so with data-clip (the page generator writes it wherever images/clips holds a
// recording, see scripts/moving-pictures.cjs). Nothing is fetched until a clip is about to play, and a
// visitor who asked for less movement or for less data never gets one.
//
// A clip plays
// - while its tile is pointed at or has the keyboard's focus, for as long as it is;
// - on the card in front of the pile, twice, when the page opens and when another game is dealt;
// - on a touch screen, on the picture nearest the middle of the screen, twice, once scrolling has stopped.
// There is never more than one at a time, and a page without this file shows every still as before.

/** What a clip belongs to: pointing at any part of it plays the clip. */
export const ZONES = ".take, .hand li, .version-list > li";
/** How often a clip plays that nobody asked for by pointing at it. */
export const ROUNDS = 2;
/** How much of a picture has to be on the screen before it counts as looked at. */
export const IN_VIEW = 0.6;

/** A clip's address, if it is one of the site's own recordings. */
export function clipOf(value) {
  return typeof value === "string" && /^\/images\/clips\/[\w.-]+\.mp4$/.test(value) && !value.includes("..") ? value : null;
}

/** Whether pictures may move for this visitor at all. */
export function allowed({ reduced = false, saveData = false, effectiveType = "" } = {}) {
  return !reduced && !saveData && !/(^|-)2g$/.test(String(effectiveType));
}

/**
 * Which of the boxes is the one a visitor is looking at: the one nearest the middle of the view among those
 * that are on the screen for the most part. Its place in the list, or -1 where there is none.
 * @param {{left: number, top: number, width: number, height: number}[]} boxes
 * @param {{width: number, height: number}} view
 */
export function nearest(boxes, view) {
  let best = -1,
    least = Infinity;
  boxes.forEach((box, i) => {
    if (!(box.width > 0 && box.height > 0)) return;
    const wide = Math.min(box.left + box.width, view.width) - Math.max(box.left, 0);
    const high = Math.min(box.top + box.height, view.height) - Math.max(box.top, 0);
    if (wide <= 0 || high <= 0 || (wide * high) / (box.width * box.height) < IN_VIEW) return;
    const far = (box.left + box.width / 2 - view.width / 2) ** 2 + (box.top + box.height / 2 - view.height / 2) ** 2;
    if (far < least) [best, least] = [i, far];
  });
  return best;
}

function start(doc = document, win = window) {
  const calm = win.matchMedia("(prefers-reduced-motion: reduce)");
  const points = win.matchMedia("(hover: hover)");
  const may = () => allowed({ reduced: calm.matches, saveData: win.navigator.connection?.saveData, effectiveType: win.navigator.connection?.effectiveType });
  const broken = new WeakSet();
  let now = null; // the clip that plays: { holder, video, rounds }

  const holderOf = (zone) => (zone?.matches("[data-clip]") ? zone : zone?.querySelector("[data-clip]")) ?? null;
  const zoneOf = (target) => (target instanceof win.Element ? target.closest(ZONES) : null);
  // Of the pile only the card in front shows its whole picture.
  const inFront = (holder) => !holder.closest(".hand") || !holder.closest("li")?.nextElementSibling;
  const front = () => holderOf(doc.querySelector(".hand li:last-child"));

  function rest() {
    if (!now) return;
    const { holder, video } = now;
    now = null;
    holder.classList.remove("moving");
    video.pause();
  }

  function make(holder, src) {
    const video = doc.createElement("video");
    video.className = "clip";
    video.muted = video.defaultMuted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.tabIndex = -1;
    video.setAttribute("aria-hidden", "true");
    video.disablePictureInPicture = true;
    video.disableRemotePlayback = true;
    // The still stays underneath and is uncovered only once there is a frame to show.
    video.addEventListener("playing", () => now?.video === video && holder.classList.add("moving"));
    video.addEventListener("ended", () => {
      if (now?.video !== video) return;
      if (--now.rounds > 0) video.play().catch(rest);
      else rest();
    });
    video.addEventListener("error", () => {
      broken.add(holder);
      if (now?.video === video) rest();
      video.remove();
    });
    video.src = src;
    const still = holder.querySelector("img");
    if (still) still.after(video);
    else holder.append(video);
    return video;
  }

  /** Plays a picture's clip: `rounds` times, or for as long as nothing else is asked for. */
  function play(holder, rounds = Infinity) {
    const src = clipOf(holder?.dataset.clip);
    if (!src || broken.has(holder) || !may() || doc.hidden) return;
    if (now?.holder === holder) {
      now.rounds = Math.max(now.rounds, rounds);
      now.video.loop = now.rounds === Infinity;
      return;
    }
    rest();
    const video = holder.querySelector("video.clip") ?? make(holder, src);
    now = { holder, video, rounds };
    video.loop = rounds === Infinity;
    try {
      video.currentTime = 0;
    } catch {}
    video.play().catch(() => now?.video === video && rest());
  }

  // Pointed at, or reached with the keyboard: the clip plays for as long as that lasts.
  let held = null;
  const hold = (zone) => {
    if (zone === held) return;
    held = zone;
    const holder = holderOf(zone);
    if (holder) play(holder);
    else if (now?.rounds === Infinity) rest();
  };
  const leave = (event) => {
    const zone = zoneOf(event.target);
    if (zone && zone === held && !zone.contains(event.relatedTarget)) hold(null);
  };
  doc.addEventListener("pointerover", (event) => event.pointerType !== "touch" && zoneOf(event.target) && hold(zoneOf(event.target)));
  doc.addEventListener("pointerout", (event) => event.pointerType !== "touch" && leave(event));
  doc.addEventListener("focusin", (event) => zoneOf(event.target) && hold(zoneOf(event.target)));
  doc.addEventListener("focusout", leave);

  // The card in front of the pile, when the page opens and when another game is dealt: after the cards
  // have landed, and not while something else is pointed at.
  let dealt = 0;
  const arrive = (wait) => {
    win.clearTimeout(dealt);
    dealt = win.setTimeout(() => {
      const holder = front();
      if (!holder || held) return;
      const box = holder.getBoundingClientRect();
      if (nearest([box], { width: win.innerWidth, height: win.innerHeight }) === 0) play(holder, ROUNDS);
    }, wait);
  };
  const pile = doc.querySelector(".hand ol");
  if (pile) {
    new win.MutationObserver(() => arrive(700)).observe(pile, { childList: true });
    if (doc.readyState === "complete") arrive(900);
    else win.addEventListener("load", () => arrive(900), { once: true });
  }

  // Without a pointer that can rest on a tile, the picture nearest the middle of the screen plays, once
  // scrolling has come to a stop. A row of tiles scrolls sideways by itself, hence the capture.
  let settled = 0,
    looked = null;
  const look = () => {
    win.clearTimeout(settled);
    if (points.matches) return;
    settled = win.setTimeout(() => {
      const holders = [...doc.querySelectorAll(`:is(${ZONES}) [data-clip], :is(${ZONES})[data-clip]`)].filter(inFront);
      const holder = holders[nearest(holders.map((each) => each.getBoundingClientRect()), { width: win.innerWidth, height: win.innerHeight })] ?? null;
      if (holder && holder !== looked && now?.holder !== holder) play(holder, ROUNDS);
      looked = holder;
    }, 350);
  };
  doc.addEventListener("scroll", look, { capture: true, passive: true });
  win.addEventListener("resize", look, { passive: true });

  // Nothing moves on a page nobody looks at, or once the visitor asks for less movement.
  doc.addEventListener("visibilitychange", () => doc.hidden && rest());
  calm.addEventListener?.("change", () => calm.matches && rest());
  win.addEventListener("pagehide", rest);
}

if (typeof document !== "undefined") start();
