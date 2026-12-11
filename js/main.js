const teamImages = {"osixdev":"assets/team/osixdev.webp","kayran":"assets/team/kayran.webp","luzefe":"assets/team/luzefe.webp","ybeccau":"assets/team/ybeccau.webp","insidetrooper":"assets/team/insidetrooper.webp","kei1koo":"assets/team/kei1koo.webp","amashirio":"assets/team/amashirio.webp","izunayagai":"assets/team/izunayagai.webp","pudim":"assets/team/pudim.webp","byy":"assets/team/byy.webp","taymede":"assets/team/taymede.webp","gustavyzyz":"assets/team/gustavyzyz.webp","hashy.y":"assets/team/hashy.y.webp"};
(() => {
  const NW = window.NW;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const brandText = (text) => esc(text).replace(/\bNebulaWorks\b/g, 'Nebula<span class="brand-name">Works</span>');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(pointer: fine)").matches;

  const storedLang = (() => {
    try {
      return localStorage.getItem("nw-lang");
    } catch {
      return null;
    }
  })();
  let lang = storedLang === "pt" || storedLang === "en" ? storedLang : (navigator.language || "").toLowerCase().startsWith("pt") ? "pt" : "en";
  const t = (key) => NW.text[lang][key] ?? NW.text.en[key] ?? "";

  const revealObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        e.target.classList.add("in");
        revealObserver.unobserve(e.target);
      }),
    { rootMargin: "0px 0px -8% 0px" }
  );
  const observeReveals = () => $$("[data-reveal]:not(.in)").forEach((el) => revealObserver.observe(el));

  function splitWords(el) {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.append(document.createTextNode(" "));
            const w = document.createElement("span");
            w.className = "w";
            const inner = document.createElement("span");
            inner.style.setProperty("--i", i++);
            inner.textContent = part;
            w.append(inner);
            frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== "BR") walk(child);
      });
    };
    walk(el);
  }

  function buildStatement() {
    const box = $("[data-statement]");
    const tmp = document.createElement("div");
    tmp.innerHTML = `${t("studioP1")} ${t("studioP2")}`;
    const words = [];
    tmp.childNodes.forEach((n) => {
      const isName = n.nodeType === 1;
      const text = n.textContent;
      text
        .split(/\s+/)
        .filter(Boolean)
        .forEach((w, i) => {
          const prev = words[words.length - 1];
          if (i === 0 && prev && !/^\s/.test(text) && /^[,.;:!?]/.test(w)) prev.suffix += w;
          else words.push({ w, isName, suffix: "" });
        });
    });
    box.innerHTML = words.map(({ w, isName, suffix }) => `<span class="sw${isName ? " nm" : ""}">${brandText(w)}</span>${suffix ? `<span class="sw">${esc(suffix)}</span>` : ""}`).join(" ");
  }

  function applyText() {
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$("[data-i18n-html]").forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    $$("[data-split]").forEach(splitWords);
    $("[data-lang]").textContent = lang === "pt" ? "EN" : "PT";
    buildStatement();
    renderGames();
    renderTeam();
    bindTilt();
    renderYouTube();
    observeReveals();
    onScroll();
  }

  const statusText = (g) => (g.status === "live" ? t("statusLive") : t("statusDev"));

  function gameArtwork(game) {
    const art = game.art?.length ? game.art : game.artSmall || [];
    return [...new Set([game.image || game.imageSmall, ...art].filter(Boolean))].slice(0, 2);
  }

  const deckSlides = NW.games.flatMap((game) => gameArtwork(game).map((src) => ({ game, src }))).slice(0, 2);
  let deckIndex = 0;

  function deckSlide(index, artworkCount, card) {
    const behind = index !== deckIndex % artworkCount;
    return `<div class="deck-slide${behind ? " is-lower" : ""}" data-slide${behind ? " inert" : ""}>${card}</div>`;
  }

  function renderDeck() {
    const deck = $("[data-hero-deck]");
    deck.classList.toggle("deck-pair", deckSlides.length === 2);
    deck.innerHTML = deckSlides.map(({ game, src }, index) => deckSlide(index, deckSlides.length, `
      <a class="deck-card deck-center" draggable="false" href="#games" data-tilt>
        <img draggable="false" src="${esc(src)}" alt="">
        <span class="glare"></span>
        <span class="pill${game.status === "live" ? " live" : ""}"><i></i><span>${esc(statusText(game))}</span></span>
        <span class="deck-name"><b>${esc(game.name)}</b><small><img draggable="false" src="assets/logo.webp" alt=""><span>${brandText(t("heroBy"))}</span></small></span>
      </a>`)).join("");
  }

  function buildWall() {
    const wall = $("[data-wall]");
    const sources = NW.games.flatMap((game) => [
      game.imageSmall || game.image,
      ...(game.artSmall || game.art || []),
    ]).filter(Boolean);
    if (!sources.length) return;
    let key = "";
    const build = () => {
      const style = getComputedStyle(wall);
      const colWidth = parseFloat(style.gridAutoColumns);
      const gap = parseFloat(style.columnGap);
      const [ratioWidth, ratioHeight] = style.getPropertyValue("--wall-tile-ratio").split("/").map(Number);
      const tileHeight = colWidth * ratioHeight / ratioWidth;
      const cols = Math.ceil(wall.offsetWidth / (colWidth + gap)) + 1;
      const visibleRows = Math.ceil(wall.offsetHeight / (tileHeight + gap)) + 1;
      // Repeat complete artwork cycles so the animation stays seamless at the join.
      const perCol = Math.ceil(visibleRows / sources.length) * sources.length;
      if (`${cols}x${perCol}` === key) return;
      key = `${cols}x${perCol}`;
      let html = "";
      for (let c = 0; c < cols; c++) {
        const list = Array.from({ length: perCol }, (_, i) => `<span style="background-image:url('${esc(sources[(c + i) % sources.length])}')"></span>`).join("");
        html += `<div class="wall-col" style="--t:${(70 + (c % 3) * 18) * (perCol / 5)}s; --dir:${c % 2 ? "reverse" : "normal"}"><div class="wall-track">${list}${list}</div></div>`;
      }
      wall.innerHTML = html;
    };
    build();
    let timer;
    addEventListener("resize", () => {
      clearTimeout(timer);
      timer = setTimeout(build, 200);
    });
  }

  function renderGames() {
    renderDeck();
    const arrow = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>`;
    const dc = `<svg viewBox="0 0 24 24" aria-hidden="true" class="ico-fill"><path d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18.2 18.2 0 0 0-5.5 0L8.6 3a19.6 19.6 0 0 0-4.9 1.4C.6 9-.3 13.6.1 18.1a19.8 19.8 0 0 0 6 3l1.3-2.1a12.8 12.8 0 0 1-2-1l.5-.4a14.1 14.1 0 0 0 12.2 0l.5.4c-.6.4-1.3.7-2 1l1.3 2.1a19.7 19.7 0 0 0 6-3c.5-5.2-.9-9.8-3.6-13.7ZM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.5 8 10.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z"/></svg>`;
    $("[data-games]").innerHTML = NW.games
      .map((g) => {
        const [first, ...rest] = g.name.split(" ");
        const primary = g.roblox
          ? `<a class="btn" href="${esc(g.roblox)}" target="_blank" rel="noopener" data-magnet>${esc(t("gamePlay"))} ${arrow}</a>`
          : `<a class="btn" href="${esc(NW.links.x)}" target="_blank" rel="noopener" data-magnet>${esc(t("gameFollow"))} ${arrow}</a>`;
        const discord = g.discord ? `<a class="btn btn-ghost" href="${esc(g.discord)}" target="_blank" rel="noopener" data-magnet>${dc} ${esc(t("gameDiscord"))}</a>` : "";
        return `<article class="game">
          <div class="game-bg" aria-hidden="true">
            <svg class="game-star" viewBox="0 0 100 100"><path d="M50 0C53 37 63 47 100 50 63 53 53 63 50 100 47 63 37 53 0 50 37 47 47 37 50 0Z"/></svg>
            <svg class="game-star game-star-sm" viewBox="0 0 100 100"><path d="M50 0C53 37 63 47 100 50 63 53 53 63 50 100 47 63 37 53 0 50 37 47 47 37 50 0Z"/></svg>
            <span class="game-beam"></span>
          </div>
          <div class="wrap game-inner">
            <div class="game-text">
              <p class="game-kicker" data-reveal><i></i>${esc(t("gameKicker"))}</p>
              <h2 class="game-title" data-reveal style="--d:.08s"><span>${esc(first)}</span>${rest.length ? `<span class="l">${esc(rest.join(" "))}</span>` : ""}</h2>
              <p class="game-tagline" data-reveal style="--d:.16s">${esc(t("gameTagline"))}</p>
              <p class="game-desc" data-reveal style="--d:.22s">${esc(g.description?.[lang] || t("gameDesc"))}</p>
            </div>
            <div class="game-card-wrap" data-reveal style="--d:.18s">
              <div class="game-card game-art" data-tilt>
                <img draggable="false" src="${esc(g.image || g.imageSmall)}" alt="${esc(g.name)}" loading="lazy">
                <span class="game-shade"></span>
                <span class="glare"></span>
                <span class="pill${g.status === "live" ? " live" : ""}"><i></i><span>${esc(statusText(g))}</span></span>
                <div class="game-card-foot"><b>${esc(g.name)}</b><span class="tag">${esc(t("gameRoblox"))}</span></div>
              </div>
            </div>
            <div class="row game-actions" data-reveal style="--d:.3s">${primary}${discord}</div>
          </div>
        </article>`;
      })
      .join("");
    bindMagnets();
  }

  const memberId = (member) => `member-${member.photo}`;

  function renderTeam() {
    const tiers = [...new Set(NW.team.map((m) => m.tier))].sort((x, y) => x - y);
    $("[data-team]").innerHTML = `<div class="pyramid">${tiers
      .map((tier, ti) => {
        const people = NW.team.filter((m) => m.tier === tier);
        return `<div class="tier tier-${tier}">${people
          .map(
            (m, i) => `<figure class="member" id="${esc(memberId(m))}" tabindex="-1" data-reveal data-spot data-tilt style="--d:${(ti * 0.14 + i * 0.06).toFixed(2)}s">
              <div class="member-photo"><img draggable="false" src="${teamImages[m.photo]}" alt="${esc(m.name)}" loading="lazy" width="480" height="480"></div>
              <figcaption><b>${esc(m.name)}</b><span>${esc(m.role[lang] || m.role.en)}</span></figcaption>
            </figure>`
          )
          .join("")}</div>`;
      })
      .join("")}</div>`;
  }

  function renderYouTube() {
    const id = NW.socials.youtube.latestVideoId;
    $("[data-yt-media]").innerHTML = id
      ? `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}" title="YouTube" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`
      : `<div class="empty"><img draggable="false" src="assets/logo.webp" alt=""><span>${esc(t("ytEmpty"))}</span></div>`;
  }

  function buildOrbit() {
    const orbit = $("[data-orbit]");
    const rings = [
      { group: "lead", r: 0.44, s: "clamp(44px, 12%, 66px)", t: "46s", dir: "normal" },
      { group: "dev", r: 0.7, s: "clamp(38px, 10%, 56px)", t: "64s", dir: "reverse" },
      { group: "community", r: 0.94, s: "clamp(34px, 9%, 50px)", t: "84s", dir: "normal" },
    ];
    rings.forEach((ring, ri) => {
      const people = NW.team.filter((m) => m.group === ring.group);
      const el = document.createElement("div");
      el.className = "ring";
      el.style.cssText = `--r: calc(var(--R) * ${ring.r}); --t: ${ring.t}; --dir: ${ring.dir}; --counter: ${ring.dir === "normal" ? "reverse" : "normal"}`;
      people.forEach((m, i) => {
        const a = (360 / people.length) * i + ri * 23;
        el.insertAdjacentHTML(
          "beforeend",
          `<a class="av" draggable="false" data-tilt href="#${encodeURIComponent(memberId(m))}" aria-label="${esc(m.name)}" style="--a:${a}deg; --s:${ring.s}"><div class="av-inner"><img draggable="false" src="${teamImages[m.photo]}" alt="" loading="lazy"><span class="av-tip" aria-hidden="true">${esc(m.name)}</span></div></a>`
        );
      });
      orbit.append(el);
    });
  }

  function bindPageLinks() {
    let selected;
    let timer;
    const clear = () => {
      clearTimeout(timer);
      selected?.classList.remove("is-highlighted");
      selected = null;
    };
    const highlight = (member) => {
      clear();
      if (!member) return;
      selected = member;
      selected.classList.add("is-highlighted");
      timer = setTimeout(clear, 3000);
    };
    const findTarget = (hash) => {
      try {
        return document.getElementById(decodeURIComponent(hash.slice(1)));
      } catch {
        return null;
      }
    };
    const navigate = (target) => {
      highlight(target.matches(".member") ? target : null);
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
    };
    const followExistingHash = () => {
      const target = findTarget(location.hash);
      if (!target) return;
      const url = new URL(location.href);
      url.hash = "";
      history.replaceState(history.state, "", url.href);
      navigate(target);
    };

    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest('a[href^="#"]');
      if (!link) return;
      const target = findTarget(link.hash);
      if (!target) return;
      event.preventDefault();
      navigate(target);
    });
    addEventListener("hashchange", followExistingHash);
    $("[data-team]").addEventListener("click", (event) => {
      const member = event.target.closest(".member");
      if (member) highlight(member);
    });
    followExistingHash();
  }

  function buildMarquee() {
    const words = ["NebulaWorks", ...NW.games.map((g) => g.name), "Roblox Studio"];
    const once = words
      .map((w, i) => `<span class="marquee-item${i % 2 ? " o" : ""}"><span>${brandText(w)}</span><img draggable="false" src="assets/logo.webp" alt=""></span>`)
      .join("");
    $("[data-marquee]").innerHTML = once.repeat(4) + once.repeat(4);
  }

  function animateCount(el) {
    const raw = el.dataset.raw;
    const m = raw.match(/^([\d.,]+)(.*)$/);
    if (!m || reduceMotion) return (el.textContent = raw);
    const target = parseFloat(m[1].replace(",", "."));
    const decimals = (m[1].split(/[.,]/)[1] || "").length;
    const start = performance.now();
    const step = (now) => {
      const p = clamp((now - start) / 1600, 0, 1);
      const v = target * (1 - Math.pow(1 - p, 4));
      el.textContent = v.toFixed(decimals) + m[2];
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function bindCounts() {
    const io = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        animateCount(e.target);
        io.unobserve(e.target);
      })
    );
    $$("[data-social-count]").forEach((el) => {
      el.dataset.raw = NW.socials[el.dataset.socialCount].count;
      el.textContent = reduceMotion ? el.dataset.raw : "0";
      io.observe(el);
    });
  }

  const compact = (n) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}K` : String(n));

  async function discordCount() {
    const code = (NW.links.discord.match(/(?:discord\.gg|invite)\/([\w-]+)/) || [])[1];
    const box = $("[data-dc-count]");
    if (!code || !box) return;
    try {
      const res = await fetch(`https://discord.com/api/v10/invites/${code}?with_counts=true`);
      if (!res.ok) return;
      const data = await res.json();
      const members = data.approximate_member_count;
      if (!members) return;
      const num = $("b", box);
      num.dataset.raw = compact(members);
      num.textContent = reduceMotion ? num.dataset.raw : "0";
      $("[data-dc-online]", box).textContent = compact(data.approximate_presence_count || 0);
      box.hidden = false;
      const io = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        animateCount(num);
        io.disconnect();
      });
      io.observe(num);
    } catch {}
  }

  function bindMagnets() {
    if (!finePointer || reduceMotion) return;
    $$("[data-magnet]:not([data-bound])").forEach((el) => {
      el.dataset.bound = "1";
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  function bindTilt() {
    if (!finePointer || reduceMotion) return;
    $$("[data-tilt]:not([data-bound])").forEach((card) => {
      card.dataset.bound = "1";
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.classList.add("tilting");
        card.style.setProperty("--ry", `${(x - 0.5) * 16}deg`);
        card.style.setProperty("--rx", `${(0.5 - y) * 12}deg`);
        card.style.setProperty("--gx", `${x * 100}%`);
        card.style.setProperty("--gy", `${y * 100}%`);
      });
      card.addEventListener("pointerleave", () => {
        card.classList.remove("tilting");
        card.style.setProperty("--ry", "0deg");
        card.style.setProperty("--rx", "0deg");
      });
    });
  }

  function bindPointerFx() {
    if (!finePointer || reduceMotion) return;
    addEventListener(
      "pointermove",
      (e) => {
        const spot = e.target.closest?.("[data-spot]");
        if (!spot) return;
        const r = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${e.clientX - r.left}px`);
        spot.style.setProperty("--my", `${e.clientY - r.top}px`);
      },
      { passive: true }
    );
  }

  const nav = $("[data-nav]");
  let lastY = 0;
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = scrollY;
      const vh = innerHeight;
      nav.classList.toggle("solid", y > 20);
      nav.classList.toggle("hide", y > lastY && y > vh * 0.8 && !$("[data-menu]").classList.contains("open"));
      lastY = y;

      const st = $("[data-statement]");
      const words = st.children;
      const r = st.getBoundingClientRect();
      const p = reduceMotion ? 1 : clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3), 0, 1);
      const lit = Math.round(p * words.length);
      for (let i = 0; i < words.length; i++) words[i].classList.toggle("lit", i < lit);

      $$(".game-art img").forEach((img) => {
        const b = img.parentElement.getBoundingClientRect();
        img.style.setProperty("--py", `${((b.top + b.height / 2 - vh / 2) * -0.08).toFixed(1)}px`);
      });
    });
  }

  function bindDeck() {
    setInterval(() => {
      if (document.hidden || document.activeElement?.closest("[data-art-deck]")) return;
      deckIndex = 1 - deckIndex;
      $$("[data-art-deck].deck-pair").forEach((deck) => {
        $$("[data-slide]", deck).forEach((slide, index) => {
          const behind = index !== deckIndex;
          slide.classList.toggle("is-lower", behind);
          slide.inert = behind;
        });
      });
    }, 5000);
  }

  function bindNav() {
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    const burger = $("[data-burger]");
    const menu = $("[data-menu]");
    const setMenu = (open) => {
      menu.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
    };
    burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
    menu.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
    addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));

    const links = $$("a", menu);
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${e.target.id}`));
        }),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    $$("main section[id]").forEach((s) => io.observe(s));

    $("[data-lang]").addEventListener("click", () => {
      lang = lang === "pt" ? "en" : "pt";
      try {
        localStorage.setItem("nw-lang", lang);
      } catch {}
      applyText();
      $$("[data-reveal]").forEach((el) => el.classList.add("in"));
    });
  }

  function bindStatic() {
    document.addEventListener("dragstart", (event) => {
      if (event.target.closest?.("img, .member-photo, .orbit-core, .av, .deck-card, .game-art, a:has(img)")) {
        event.preventDefault();
      }
    }, { capture: true });
    $$("[data-link]").forEach((a) => (a.href = NW.links[a.dataset.link] || "#"));
    $$("[data-social-handle]").forEach((el) => (el.textContent = NW.socials[el.dataset.socialHandle].handle));
    $("[data-year]").textContent = new Date().getFullYear();
  }

  function sky() {
    const neb = $("[data-nebula]");
    const nctx = neb.getContext("2d");
    const sk = $("[data-sky]");
    const sctx = sk.getContext("2d");
    const SCALE = 0.25;
    let W = 0;
    let H = 0;
    let dpr = 1;
    let stars = [];
    let meteors = [];
    let px = 0;
    let py = 0;
    let tx = 0;
    let ty = 0;
    const clouds = [
      { x: 0.74, y: 0.32, r: 0.55, c: "165,142,243", a: 0.55, sx: 0.07, sy: 0.05, p: 0 },
      { x: 0.88, y: 0.72, r: 0.42, c: "107,79,216", a: 0.62, sx: 0.05, sy: 0.08, p: 1.7 },
      { x: 0.55, y: 0.12, r: 0.3, c: "255,255,255", a: 0.1, sx: 0.09, sy: 0.04, p: 3.1 },
      { x: 0.18, y: 0.9, r: 0.4, c: "86,60,190", a: 0.42, sx: 0.06, sy: 0.06, p: 4.4 },
      { x: 0.96, y: 0.08, r: 0.3, c: "200,185,255", a: 0.32, sx: 0.08, sy: 0.07, p: 5.2 },
    ];

    function resize() {
      W = sk.clientWidth;
      H = sk.clientHeight;
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      sk.width = W * dpr;
      sk.height = H * dpr;
      neb.width = Math.max(1, Math.round(W * SCALE));
      neb.height = Math.max(1, Math.round(H * SCALE));
      const count = Math.round((W * H) / 4200);
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() < 0.07 ? 1.4 + Math.random() * 0.6 : 0.4 + Math.random() * 0.7,
        b: 0.25 + Math.random() * 0.6,
        tw: 0.6 + Math.random() * 2.2,
        ph: Math.random() * 6.28,
        d: 0.2 + Math.random() * 0.8,
      }));
    }

    function drawNebula(s) {
      const w = neb.width;
      const h = neb.height;
      nctx.globalCompositeOperation = "source-over";
      nctx.clearRect(0, 0, w, h);
      nctx.globalCompositeOperation = "lighter";
      const m = Math.max(w, h);
      for (const c of clouds) {
        const cx = (c.x + Math.sin(s * c.sx + c.p) * 0.06 + px * 0.04) * w;
        const cy = (c.y + Math.cos(s * c.sy + c.p) * 0.06 + py * 0.04) * h;
        const r = c.r * m * (1 + Math.sin(s * 0.2 + c.p) * 0.07);
        const g = nctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, `rgba(${c.c},${c.a})`);
        g.addColorStop(0.45, `rgba(${c.c},${c.a * 0.35})`);
        g.addColorStop(1, `rgba(${c.c},0)`);
        nctx.fillStyle = g;
        nctx.fillRect(0, 0, w, h);
      }
    }

    function drawSky(s, dt) {
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sctx.clearRect(0, 0, W, H);
      for (const st of stars) {
        const a = st.b * (0.55 + 0.45 * Math.sin(s * st.tw + st.ph));
        const x = st.x - px * 14 * st.d;
        const y = st.y - py * 14 * st.d;
        sctx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`;
        sctx.beginPath();
        sctx.arc(x, y, st.r, 0, 6.283);
        sctx.fill();
        if (st.r > 1.3) {
          sctx.fillStyle = `rgba(201,187,255,${(a * 0.25).toFixed(3)})`;
          sctx.beginPath();
          sctx.arc(x, y, st.r * 3.2, 0, 6.283);
          sctx.fill();
        }
      }
      if (Math.random() < dt * 0.35 && meteors.length < 2) {
        const ang = 0.5 + Math.random() * 0.35;
        meteors.push({ x: Math.random() * W * 0.9 + W * 0.2, y: Math.random() * H * 0.35, vx: -Math.cos(ang) * 900, vy: Math.sin(ang) * 900, life: 0, max: 0.7 + Math.random() * 0.4 });
      }
      meteors = meteors.filter((m) => {
        m.life += dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        const k = 1 - m.life / m.max;
        if (k <= 0) return false;
        const g = sctx.createLinearGradient(m.x, m.y, m.x - m.vx * 0.12, m.y - m.vy * 0.12);
        g.addColorStop(0, `rgba(255,255,255,${k})`);
        g.addColorStop(1, "rgba(165,142,243,0)");
        sctx.strokeStyle = g;
        sctx.lineWidth = 1.6;
        sctx.lineCap = "round";
        sctx.beginPath();
        sctx.moveTo(m.x, m.y);
        sctx.lineTo(m.x - m.vx * 0.12, m.y - m.vy * 0.12);
        sctx.stroke();
        return true;
      });
    }

    let visible = true;
    let last = 0;
    function loop(now) {
      requestAnimationFrame(loop);
      if (!visible || now - last < 30) return;
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.03;
      last = now;
      px += (tx - px) * 0.05;
      py += (ty - py) * 0.05;
      drawNebula(now / 1000);
      drawSky(now / 1000, dt);
    }

    resize();
    drawNebula(0);
    drawSky(0, 0);
    addEventListener("resize", () => {
      resize();
      drawNebula(performance.now() / 1000);
      drawSky(performance.now() / 1000, 0);
    });
    if (reduceMotion) return;
    addEventListener(
      "pointermove",
      (e) => {
        tx = e.clientX / innerWidth - 0.5;
        ty = e.clientY / innerHeight - 0.5;
      },
      { passive: true }
    );
    new IntersectionObserver(([entry]) => (visible = entry.isIntersecting)).observe(sk);
    requestAnimationFrame(loop);
  }

  function intro() {
    const loader = $("[data-loader]");
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      loader.classList.add("done");
      document.body.classList.remove("loading");
      setTimeout(() => document.body.classList.add("ready"), reduceMotion ? 0 : 250);
      setTimeout(() => loader.remove(), 900);
    };
    const minTime = reduceMotion ? 0 : 1100;
    const started = performance.now();
    const onLoad = () => setTimeout(finish, Math.max(0, minTime - (performance.now() - started)));
    if (document.readyState === "complete") onLoad();
    else addEventListener("load", onLoad);
    setTimeout(finish, 3500);
  }

  intro();
  bindStatic();
  buildOrbit();
  buildMarquee();
  buildWall();
  applyText();
  bindPageLinks();
  bindDeck();
  bindCounts();
  discordCount();
  bindNav();
  bindMagnets();
  bindPointerFx();
  sky();
})();
