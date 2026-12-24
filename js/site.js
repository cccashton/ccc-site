// Shared header, footer, and interactive pieces. Menu items are edited here, once, for every page.

// Visit is the header button (CTA).
const NAV = [
  { href: "index.html", label: "Home" },
  { href: "about.html", label: "About" },
  { href: "beliefs.html", label: "Beliefs" },
  { href: "ministries.html", label: "Ministries" },
  { href: "sermons.html", label: "Sermons" },
  { href: "resources.html", label: "Resources" }
];
const CTA = { href: "visit.html", label: "Plan a visit" };

// Yellow editor notes (.placeholder) only show while previewing locally, never on the live site.
if (/^(localhost|127\.0\.0\.1|)$/.test(location.hostname)) document.documentElement.classList.add("editing");

const SERVICE = { day: 0, hour: 11, minute: 0, lengthMinutes: 105, tz: "America/New_York" };

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const toDate = d => new Date(d + "T12:00:00");
const fmtDate = d => toDate(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
const telHref = p => "tel:" + p.replace(/[^0-9]/g, "");

// ---------- Header / footer ----------
const brandMark = () => `
  <img src="${SITE.logo}" alt="">
  <span class="wordmark" aria-hidden="true"><span class="w1">CHRIST</span><span class="w2">community</span><span class="w3">CHURCH</span></span>`;

function renderHeader() {
  const page = location.pathname.split("/").pop() || "index.html";
  const cur = href => href === page ? ' aria-current="page"' : "";
  const links = NAV.map(n => `<li><a href="${n.href}"${cur(n.href)}>${n.label}</a></li>`).join("")
    + `<li class="nav-cta"><a class="btn" href="${CTA.href}"${cur(CTA.href)}>${CTA.label}</a></li>`;
  const main = $("main");
  if (main) main.id = "main";
  document.body.insertAdjacentHTML("afterbegin", `<a class="skip-link" href="#main">Skip to content</a>`);
  $("#site-header").innerHTML = `
    <div class="container header-inner">
      <a class="brand" href="index.html" aria-label="${esc(SITE.name)}, home">${brandMark()}</a>
      <button class="nav-toggle" aria-expanded="false" aria-controls="main-nav"><span class="bars"></span>Menu</button>
      <nav id="main-nav" aria-label="Main"><ul>${links}</ul></nav>
    </div>`;
  const btn = $(".nav-toggle");
  btn.addEventListener("click", () => btn.setAttribute("aria-expanded", document.body.classList.toggle("nav-open")));
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && document.body.classList.contains("nav-open")) { document.body.classList.remove("nav-open"); btn.setAttribute("aria-expanded", false); btn.focus(); }
  });
}

function socialLinks() {
  return [["YouTube", SITE.youtube], ["Facebook", SITE.facebook], ["Instagram", SITE.instagram], ["X", SITE.x], ["Podcast", SITE.podcast]]
    .filter(([, url]) => url).map(([n, url]) => `<a href="${url}" target="_blank" rel="noopener">${n}</a>`).join("");
}

function renderFooter() {
  $("#site-footer").innerHTML = `
    <div class="container footer-grid">
      <div><div class="footer-brand">${brandMark()}</div><p class="footer-tagline">${esc(SITE.tagline)}</p></div>
      <div><h3>Worship with us</h3><p>${esc(SITE.serviceTime)}<br>${esc(SITE.address)}</p></div>
      <div><h3>Contact</h3><p><a href="mailto:${SITE.email}">${esc(SITE.email)}</a><br>
        <a href="${telHref(SITE.phone)}">${esc(SITE.phone)}</a><br>Mail: ${esc(SITE.mailingAddress)}</p></div>
      <div><h3>Connect</h3><div class="social">${socialLinks()}</div></div>
    </div>
    <p class="container copyright">&copy; ${new Date().getFullYear()} ${esc(SITE.name)}, ${esc(SITE.location)}</p>`;
}

function fillSiteFields() {
  $$("[data-site]").forEach(el => {
    const key = el.dataset.site, val = SITE[key];
    el.textContent = val;
    if (key === "email") el.href = "mailto:" + val;
    if (key === "phone") el.href = telHref(val);
  });
  $$("[data-youtube]").forEach(el => { if (SITE.youtube) el.href = SITE.youtube; else el.hidden = true; });
  $$("[data-podcast]").forEach(el => { if (SITE.podcast) el.href = SITE.podcast; else el.hidden = true; });
  const hero = $(".hero");
  if (hero && SITE.heroImage) { hero.classList.add("has-photo"); hero.style.setProperty("--hero-img", `url("${SITE.heroImage}")`); }
  if (!SITE.youtube) $$(".yt-only").forEach(el => el.hidden = true);
}

// ---------- Scroll niceties ----------
function scrollEffects() {
  const header = $("#site-header");
  const top = document.createElement("button");
  top.className = "to-top"; top.setAttribute("aria-label", "Back to top"); top.textContent = "↑";
  top.addEventListener("click", () => window.scrollTo({ top: 0 }));
  document.body.append(top);
  const onScroll = () => {
    header.classList.toggle("scrolled", scrollY > 8);
    top.classList.toggle("show", scrollY > 700);
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

// Sticky in-page menu that highlights the section you're reading
function scrollSpy() {
  const nav = $(".subnav");
  if (!nav) return;
  const links = $$("a[href^='#']", nav);
  const map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.remove("active"));
      const a = map.get(e.target.id);
      a.classList.add("active");
      a.scrollIntoView({ block: "nearest", inline: "center" });
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  map.forEach((a, id) => { const s = document.getElementById(id); if (s) obs.observe(s); });
}

// ---------- Next service countdown ----------
function nowInChurchTime() {
  return new Date(new Date().toLocaleString("en-US", { timeZone: SERVICE.tz }));
}

function renderNextService() {
  const box = $("#next-service");
  if (!box) return;
  const label = $(".when", box), text = $(".countdown-text", box);
  const update = () => {
    const now = nowInChurchTime();
    const start = new Date(now);
    start.setDate(now.getDate() + ((SERVICE.day - now.getDay() + 7) % 7));
    start.setHours(SERVICE.hour, SERVICE.minute, 0, 0);
    const end = new Date(start.getTime() + SERVICE.lengthMinutes * 60000);
    if (now >= end) start.setDate(start.getDate() + 7);
    const live = now >= start && now < end && start.getDate() === now.getDate();
    box.classList.toggle("live", live);
    if (live) {
      label.textContent = "Happening now";
      text.textContent = "We're live. Join us in person or online.";
      return;
    }
    const mins = Math.round((start - now) / 60000);
    const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
    const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
    const dayDiff = Math.round((new Date(start).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 864e5);
    label.textContent = dayDiff === 0 ? "Today" : dayDiff === 1 ? "Tomorrow" : "This Sunday";
    text.textContent = "Starts in " + (d ? `${plural(d, "day")}, ${plural(h, "hour")}` : h ? `${plural(h, "hour")}, ${plural(m, "minute")}` : plural(Math.max(m, 1), "minute"));
  };
  update();
  setInterval(update, 30000);
}

// Today's date at the church as YYYY-MM-DD, so "until" items stay up through the whole last day
const todayAtChurch = () => {
  const d = nowInChurchTime(), two = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
};

// ---------- Announcements ----------
function renderAnnouncements() {
  const el = $("#announcements");
  if (!el) return;
  const today = todayAtChurch();
  const items = ANNOUNCEMENTS.filter(a => !a.until || a.until >= today);
  if (!items.length) {
    el.innerHTML = `<p class="notice">No announcements this week. Questions? Email <a href="mailto:${SITE.email}">${esc(SITE.email)}</a>.</p>`;
    return;
  }
  el.innerHTML = items.map(a => {
    const d = toDate(a.date);
    return `
      <article class="announce">
        <div class="date-chip" aria-label="${fmtDate(a.date)}"><span>${d.toLocaleDateString("en-US", { month: "short" })}</span><strong>${d.getDate()}</strong></div>
        <div>
          <h3>${esc(a.title)}</h3>
          <p>${esc(a.text)}</p>
          ${a.link ? `<a class="text-link" href="${a.link}">${esc(a.linkText || "Learn more")}</a>` : ""}
        </div>
      </article>`;
  }).join("");
}

// ---------- Home page banner (FEATURED in data.js) ----------
function renderFeatured() {
  const el = $("#featured");
  if (!el) return;
  const today = todayAtChurch();
  const items = (typeof FEATURED === "undefined" ? [] : FEATURED).filter(f => f.image && (!f.until || f.until >= today));
  if (!items.length) { el.closest("section")?.remove(); return; }
  slideshow(el, items.map((f, i) => {
    const hasText = f.title || f.text;
    const img = `<img src="${esc(f.image)}" alt="${esc(f.alt || f.title || "")}"${i ? ' loading="lazy"' : ""}>`;
    return `
      <article class="feature slide${hasText ? "" : " image-only"}">
        ${f.link && !hasText ? `<a class="feature-img" href="${esc(f.link)}">${img}</a>` : `<div class="feature-img">${img}</div>`}
        ${hasText ? `<div class="feature-text">
          ${f.label ? `<p class="eyebrow">${esc(f.label)}</p>` : ""}
          ${f.title ? `<h2>${esc(f.title)}</h2>` : ""}
          ${f.text ? `<p>${esc(f.text)}</p>` : ""}
          ${f.link ? `<a class="btn" href="${esc(f.link)}">${esc(f.linkText || "Learn more")}</a>` : ""}
        </div>` : ""}
      </article>`;
  }), "Featured", "slide");
}

// ---------- Slideshow (used by the banner) ----------
// All slides share one grid cell, so the box keeps the tallest slide's height and nothing jumps.
function slideshow(el, slidesHtml, label, noun) {
  const n = slidesHtml.length;
  el.innerHTML = `
    <div class="slides">${slidesHtml.join("")}</div>
    ${n > 1 ? `
    <div class="slide-controls">
      <button class="slide-btn prev" aria-label="Previous ${noun}">&#8592;</button>
      <div class="slide-dots">${slidesHtml.map((_, i) => `<button class="slide-dot" aria-label="Show ${noun} ${i + 1}"${i ? "" : ' aria-current="true"'}></button>`).join("")}</div>
      <button class="slide-btn next" aria-label="Next ${noun}">&#8594;</button>
      <span class="visually-hidden slide-count" aria-live="polite"></span>
      <button class="slide-btn pause" aria-label="Pause slideshow">&#10074;&#10074;</button>
    </div>` : ""}`;
  el.classList.add("slider");
  el.setAttribute("role", "region");
  el.setAttribute("aria-roledescription", "carousel");
  el.setAttribute("aria-label", label);
  $$(".slide", el).forEach((s, i) => {
    s.setAttribute("role", "group");
    s.setAttribute("aria-roledescription", "slide");
    s.setAttribute("aria-label", `${i + 1} of ${n}`);
    s.hidden = i > 0;
  });
  if (n < 2) return;

  const slides = $$(".slide", el), dots = $$(".slide-dot", el), count = $(".slide-count", el), pauseBtn = $(".pause", el);
  let cur = 0, timer = null, paused = matchMedia("(prefers-reduced-motion: reduce)").matches, hovering = false;
  const show = i => {
    cur = (i + n) % n;
    slides.forEach((s, j) => s.hidden = j !== cur);
    dots.forEach((d, j) => j === cur ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current"));
    // Tell screen readers about the change only when the visitor caused it, not on every autoplay tick
    count.textContent = paused || hovering ? `${noun} ${cur + 1} of ${n}` : "";
  };
  const schedule = () => { clearInterval(timer); if (!paused && !hovering) timer = setInterval(() => show(cur + 1), 7000); };
  const setPaused = p => {
    paused = p;
    pauseBtn.innerHTML = p ? "&#9654;" : "&#10074;&#10074;";
    pauseBtn.setAttribute("aria-label", p ? "Play slideshow" : "Pause slideshow");
    schedule();
  };
  $(".prev", el).addEventListener("click", () => { show(cur - 1); schedule(); });
  $(".next", el).addEventListener("click", () => { show(cur + 1); schedule(); });
  dots.forEach((d, i) => d.addEventListener("click", () => { show(i); schedule(); }));
  pauseBtn.addEventListener("click", () => setPaused(!paused));
  // Stop moving while someone is reading or using it
  el.addEventListener("mouseenter", () => { hovering = true; schedule(); });
  el.addEventListener("mouseleave", () => { hovering = false; schedule(); });
  el.addEventListener("focusin", () => { hovering = true; schedule(); });
  el.addEventListener("focusout", e => { if (!el.contains(e.relatedTarget)) { hovering = false; schedule(); } });
  // Swipe on phones
  let x0 = null;
  el.addEventListener("touchstart", e => x0 = e.touches[0].clientX, { passive: true });
  el.addEventListener("touchend", e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { show(cur + (dx < 0 ? 1 : -1)); schedule(); }
  });
  setPaused(paused);
}

// ---------- Sermons ----------
const SERMONS_PER_PAGE = 10; // how many the Sermons page shows at first, and adds with each "Show older sermons"
const SERIES_BUTTONS = 5;     // newest series that get a button; older ones are found by search

function parseYouTube(url) {
  if (!url) return null;
  try {
    const u = new URL(url);
    const id = u.hostname.includes("youtu.be") ? u.pathname.slice(1) : u.searchParams.get("v") || u.pathname.split("/").pop();
    const t = u.searchParams.get("t") || "0";
    const m = t.match(/(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?/);
    const start = (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
    return { id, start };
  } catch { return null; }
}

// "1:05:23" or "34:40" -> seconds
const clockToSec = c => c ? String(c).split(":").reduce((t, n) => t * 60 + (+n || 0), 0) : 0;
const secToLength = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m} min`; };

function sermonCard(s, i) {
  const yt = parseYouTube(s.video);
  const len = s.start && s.end ? clockToSec(s.end) - clockToSec(s.start) : 0;
  return `
    <article class="sermon-card">
      ${yt ? `<button class="thumb" data-index="${i}" aria-label="Play ${esc(s.title)}">
        <img src="https://i.ytimg.com/vi/${yt.id}/hqdefault.jpg" alt="" loading="lazy" onerror="this.remove()"><span class="play"></span>${len > 0 ? `<span class="duration">${secToLength(len)}</span>` : ""}</button>` : ""}
      <div>
        <p class="sermon-info">${fmtDate(s.date)}</p>
        <h3>${esc(s.title)}</h3>
        <p class="sermon-info">${s.series ? `<span class="series">${esc(s.series)}</span>` : ""}${esc(s.speaker)}, ${esc(s.passage)}</p>
      </div>
      ${s.audio ? `<audio controls preload="none" src="${s.audio}"></audio>` : ""}
    </article>`;
}

function videoModal() {
  const dlg = document.createElement("dialog");
  dlg.className = "video-modal";
  dlg.innerHTML = `<div class="modal-bar"><h3></h3><div class="modal-actions"><a class="yt-link" target="_blank" rel="noopener">Watch on YouTube</a><button class="close">Close</button></div></div><div class="frame"></div>`;
  document.body.append(dlg);
  const close = () => dlg.close();
  $(".close", dlg).addEventListener("click", close);
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
  dlg.addEventListener("close", () => $(".frame", dlg).innerHTML = "");
  return s => {
    const yt = parseYouTube(s.video);
    $("h3", dlg).textContent = s.title;
    const start = s.start ? clockToSec(s.start) : yt.start, end = clockToSec(s.end);
    const watchUrl = `https://www.youtube.com/watch?v=${yt.id}${start ? `&t=${start}s` : ""}`;
    // YouTube refuses to play embeds (error 153, "video player configuration error") when the page
    // has no web address, e.g. an .html file opened straight from the computer. Open YouTube instead.
    if (!/^https?:$/.test(location.protocol)) { window.open(watchUrl, "_blank", "noopener"); return; }
    $(".yt-link", dlg).href = watchUrl;
    const params = new URLSearchParams({ autoplay: 1, start, rel: 0, playsinline: 1, origin: location.origin });
    if (end > start) params.set("end", end);
    $(".frame", dlg).innerHTML = `<iframe src="https://www.youtube.com/embed/${yt.id}?${params}" title="${esc(s.title)}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`;
    dlg.showModal();
  };
}

function renderSermons() {
  const latest = $("#latest-sermon"), list = $("#sermon-list");
  if (!latest && !list) return;
  const play = videoModal();
  document.addEventListener("click", e => {
    const b = e.target.closest(".thumb[data-index]");
    if (b) play(SERMONS[b.dataset.index]);
  });
  if (latest && SERMONS.length) latest.innerHTML = sermonCard(SERMONS[0], 0);
  if (!list) return;

  const search = $("#sermon-search"), speakerSel = $("#speaker-filter"), chips = $("#series-chips"), count = $("#result-count"),
    yearSel = $("#year-filter"), more = $("#sermons-more");
  [...new Set(SERMONS.map(s => s.speaker))].forEach(sp => speakerSel.add(new Option(sp, sp)));
  const series = ["All", ...[...new Set(SERMONS.map(s => s.series).filter(Boolean))].slice(0, SERIES_BUTTONS)];
  let activeSeries = "All", limit = SERMONS_PER_PAGE;
  const years = [...new Set(SERMONS.map(s => s.date.slice(0, 4)))].sort().reverse();
  years.forEach(y => yearSel.add(new Option(y, y)));
  yearSel.hidden = years.length < 2;
  chips.innerHTML = series.map(s => `<button class="chip" aria-pressed="${s === "All"}">${esc(s)}</button>`).join("");
  chips.addEventListener("click", e => {
    const c = e.target.closest(".chip");
    if (!c) return;
    activeSeries = c.textContent;
    $$(".chip", chips).forEach(x => x.setAttribute("aria-pressed", x === c));
    restart();
  });
  const draw = () => {
    const q = search.value.trim().toLowerCase(), sp = speakerSel.value, yr = yearSel.value;
    const items = SERMONS.map((s, i) => [s, i]).filter(([s]) =>
      (!sp || s.speaker === sp) && (!yr || s.date.startsWith(yr)) && (activeSeries === "All" || s.series === activeSeries) &&
      [s.title, s.passage, s.series, s.speaker].join(" ").toLowerCase().includes(q));
    list.innerHTML = items.slice(0, limit).map(([s, i]) => sermonCard(s, i)).join("") || `<p class="notice">No sermons match that search. Try a book of the Bible, like "Exodus".</p>`;
    const shown = Math.min(limit, items.length), filtered = q || sp || yr || activeSeries !== "All";
    count.textContent = filtered
      ? `${items.length} matching sermon${items.length === 1 ? "" : "s"}${shown < items.length ? `, showing the newest ${shown}` : ""}`
      : shown < items.length ? `Showing the ${shown} most recent of ${items.length} sermons` : `${items.length} sermons`;
    more.hidden = shown >= items.length;
    more.textContent = "Show older sermons";
  };
  // A new search or filter goes back to the first page of results
  const restart = () => { limit = SERMONS_PER_PAGE; draw(); };
  more.addEventListener("click", () => {
    const first = limit;
    limit += SERMONS_PER_PAGE;
    draw();
    // Keep keyboard and screen reader users at the first sermon that was just added
    const next = list.children[first], target = next && ($(".thumb", next) || next);
    if (target) { if (target === next) next.tabIndex = -1; target.focus({ preventScroll: true }); }
  });
  search.addEventListener("input", restart);
  speakerSel.addEventListener("change", restart);
  yearSel.addEventListener("change", restart);
  draw();
}

// ---------- People: initials avatars ----------
function renderAvatars() {
  $$(".person").forEach(p => {
    const name = $("h3", p).textContent.replace(/&/g, " ");
    const initials = name.split(/\s+/).filter(Boolean).map(w => w[0]).filter(c => /[A-Z]/.test(c));
    const av = document.createElement("span");
    av.className = "avatar"; av.setAttribute("aria-hidden", "true");
    av.textContent = (initials[0] || "") + (initials[initials.length - 1] || "");
    p.prepend(av);
  });
}

// ---------- Book recommendations ----------
function renderBooks() {
  const el = $("#books-list");
  if (!el || typeof BOOKS === "undefined") return;
  const q = b => encodeURIComponent(`${b.title.replace(/[’']/g, "'")} ${b.author.split(" and ")[0]}`);
  el.innerHTML = BOOKS.map((b, i) => `
    <article class="book">
      <span class="book-num" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
      <div>
        <h3>${esc(b.title)}</h3>
        <p class="book-author">${esc(b.author)}</p>
        <div class="book-text" id="book-${i}">${b.text.split("\n\n").map(p => `<p>${esc(p)}</p>`).join("")}</div>
        <div class="book-actions">
          <button class="book-more" aria-expanded="false" aria-controls="book-${i}">Read more</button>
          <a href="https://www.amazon.com/s?k=${q(b)}&i=stripbooks" target="_blank" rel="noopener">Amazon</a>
          <a href="https://www.christianbook.com/apps/search?Ntt=${q(b)}" target="_blank" rel="noopener">Christianbook</a>
        </div>
      </div>
    </article>`).join("");
  // Only offer "Read more" where the description is actually cut off.
  $$(".book", el).forEach(card => {
    const text = $(".book-text", card), btn = $(".book-more", card);
    if (text.scrollHeight <= text.clientHeight + 2) { btn.remove(); text.classList.add("open"); return; }
    btn.addEventListener("click", () => {
      const open = text.classList.toggle("open");
      btn.setAttribute("aria-expanded", open);
      btn.textContent = open ? "Show less" : "Read more";
    });
  });
}

// ---------- Copy buttons ----------
function copyButtons() {
  $$("[data-copy]").forEach(b => b.addEventListener("click", async () => {
    await navigator.clipboard.writeText(SITE[b.dataset.copy]);
    const old = b.textContent;
    b.textContent = "Copied";
    setTimeout(() => b.textContent = old, 1600);
  }));
}

renderHeader();
renderFooter();
fillSiteFields();
scrollEffects();
scrollSpy();
renderNextService();
renderFeatured();
renderAnnouncements();
renderSermons();
renderAvatars();
renderBooks();
copyButtons();
