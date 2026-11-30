// What the Ai: theme switch, the typing brand, a version picked at random and
// the hand of cards on the homepage. Every link on the site works without this file.
(() => {
  const root = document.documentElement;
  const toggle = document.getElementById("darkModeToggle");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");
  let explicitTheme = false;
  try {
    explicitTheme = ["true", "false"].includes(localStorage.getItem("darkMode"));
  } catch {
    /* The theme still works without storage. */
  }
  function updateThemeButton() {
    const dark = root.classList.contains("dark-mode");
    const label = dark ? "Switch to light mode" : "Switch to dark mode";
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.setAttribute("aria-label", label);
    toggle.title = label;
  }
  if (toggle) {
    toggle.hidden = false;
    updateThemeButton();
    toggle.addEventListener("click", () => {
      const dark = root.classList.toggle("dark-mode");
      explicitTheme = true;
      try {
        localStorage.setItem("darkMode", String(dark));
      } catch {
        /* Remembered for this page only. */
      }
      updateThemeButton();
    });
    systemTheme.addEventListener("change", (event) => {
      if (explicitTheme) return;
      root.classList.toggle("dark-mode", event.matches);
      updateThemeButton();
    });
  }

  // A picture that cannot be loaded leaves its place empty instead of a broken-image mark.
  function watch(img) {
    const hide = () => (img.style.visibility = "hidden");
    img.addEventListener("error", hide);
    img.addEventListener("load", () => (img.style.visibility = ""));
    if (img.complete && !img.naturalWidth) hide();
  }
  document.querySelectorAll(".screen img, .hand img, .shot img, .ed img").forEach(watch);

  // "Surprise me" leads to a version picked at random, a different one every time the page is shown.
  const surprise = document.getElementById("surprise");
  const editions = [...new Set([...document.querySelectorAll(".takes a[href]")].map((a) => a.getAttribute("href")))];
  function pick() {
    const others = editions.filter((href) => href !== surprise.getAttribute("href"));
    if (others.length) surprise.setAttribute("href", others[Math.floor(Math.random() * others.length)]);
  }
  if (surprise) {
    pick();
    addEventListener("pageshow", (event) => event.persisted && pick());
  }

  // The pile on the homepage: one game as each model built it, a card per
  // version. "Deal another game" lays out the next game, read from the
  // line-ups further down the page.
  const hand = document.getElementById("hand"),
    deal = document.getElementById("deal"),
    caption = document.getElementById("hand-caption");
  const games = [...document.querySelectorAll(".game-item[data-lineup]")]
    .map((item) => {
      const title = item.querySelector(".game-title a");
      const seen = new Set();
      const cards = [...item.querySelectorAll(".take a[href]")]
        .map((a) => ({ href: a.getAttribute("href"), src: a.querySelector("img")?.getAttribute("src"), model: a.querySelector(".who")?.textContent ?? "" }))
        .filter((card) => card.src && !seen.has(card.src) && seen.add(card.src))
        .reverse(); // the first-listed version ends up in front
      return { name: title?.textContent ?? "", hub: title?.getAttribute("href") ?? "/", color: item.style.getPropertyValue("--c"), ink: item.style.getPropertyValue("--on-c"), cards };
    })
    .filter((game) => game.name && game.cards.length > 1);
  if (hand && deal && caption && games.length > 1) {
    const list = hand.querySelector("ol");
    const shown = caption.querySelector("a")?.getAttribute("href");
    // every other game once, in an order of its own, before the first one comes round again
    const queue = games.filter((game) => game.hub !== shown);
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    queue.push(...games.filter((game) => game.hub === shown));
    const numbers = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
    let turn = 0,
      busy = false;
    async function dealNext() {
      if (busy) return;
      busy = true;
      const game = queue[turn++ % queue.length];
      const images = [];
      const items = game.cards.map((card, i) => {
        const item = document.createElement("li"),
          link = document.createElement("a"),
          img = new Image(480, 480),
          model = document.createElement("span");
        item.style.setProperty("--i", String(i));
        link.href = card.href;
        link.setAttribute("aria-label", `${game.name} by ${card.model}`);
        img.alt = "";
        img.decoding = "async";
        img.src = card.src;
        watch(img);
        images.push(img);
        model.textContent = card.model;
        link.append(model, img);
        item.append(link);
        return item;
      });
      // The cards are laid out once their pictures are there, or after a moment at the latest.
      await Promise.race([Promise.all(images.map((img) => img.decode().catch(() => {}))), new Promise((done) => setTimeout(done, 700))]);
      try {
        hand.style.setProperty("--c", game.color);
        hand.style.setProperty("--on-c", game.ink);
        hand.style.setProperty("--n", String(items.length));
        list.replaceChildren(...items);
        const title = document.createElement("a");
        title.href = game.hub;
        title.textContent = game.name;
        caption.setAttribute("aria-live", "polite");
        caption.replaceChildren(title, `, as ${numbers[items.length] ?? items.length} models built it`);
      } finally {
        busy = false;
      }
    }
    deal.hidden = false;
    deal.addEventListener("click", dealNext);
  }
  const year = document.getElementById("copyright-year");
  if (year) year.textContent = String(new Date().getFullYear());

  // The brand asks its question in a different language every few seconds.
  const title = document.getElementById("dynamic-title");
  const titles = ["What the Ai", "¿Qué la IA?", "Quoi l’IA ?", "Was die KI?", "Cosa l’IA?", "O que a IA?", "Что за ИИ?", "何だAI？", "什么AI？", "뭐야 AI?", "ما ال IA؟", "क्या एआई?", "Wat de AI?", "Vad AI?", "Hva AI?", "Hvad AI?", "Mitä tekoäly?", "Co AI?", "Ne AI?", "Τι το AI;", "מה ה-AI?"];
  const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  const letters = (text) => (segmenter ? [...segmenter.segment(text)].map((x) => x.segment) : Array.from(text));
  let index = 0,
    count = letters(titles[0]).length,
    deleting = true,
    timer;
  function tick() {
    if (motion.matches || document.hidden) return;
    const chars = letters(titles[index]);
    count += deleting ? -1 : 1;
    title.textContent = chars.slice(0, count).join("");
    let delay = deleting ? 45 : 90;
    if (count === 0) {
      deleting = false;
      index = (index + 1) % titles.length;
      delay = 180;
    } else if (!deleting && count === chars.length) {
      deleting = true;
      delay = 4500;
    }
    timer = setTimeout(tick, delay);
  }
  function scheduleTitle() {
    clearTimeout(timer);
    if (motion.matches) {
      title.textContent = titles[0];
      index = 0;
      count = letters(titles[0]).length;
      deleting = true;
    } else if (!document.hidden) timer = setTimeout(tick, 4500);
  }
  if (title) {
    motion.addEventListener("change", scheduleTitle);
    document.addEventListener("visibilitychange", scheduleTitle);
    scheduleTitle();
  }
  const logo = document.getElementById("spin-emoji");
  if (logo) {
    logo.addEventListener("click", (event) => {
      if (motion.matches) return;
      event.preventDefault();
      logo.classList.remove("spin");
      void logo.offsetWidth;
      logo.classList.add("spin");
    });
    logo.addEventListener("animationend", () => logo.classList.remove("spin"));
  }
})();
