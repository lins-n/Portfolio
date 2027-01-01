/*
  Everything that moves in the exhibition. React draws the page once; this
  fills it with photos and animates it directly, frame by frame.
  Returns a function that undoes all of it when the visitor leaves.
*/
import { photoUrl } from "./months";
import mountSound from "./sound";
import loadLikes from "./likes";
import mountSky from "./sky";
import { add, load, remove } from "./signatures";

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const make = (tag, cls) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  return e;
};

const FOLD = (34 * Math.PI) / 180; // how far each page turns away
const NARROW = 820; // px, where the phone layout starts

/*
  Where photos sit on the wall, per number of columns: a block of `rows` rows
  that repeats down the page. Each spot is [row, column, size]; size 2 is a
  large photo, two columns wide and two rows tall.
*/
const SCATTER = {
  8: { rows: 7, spots: [
    [1, 1, 2], [1, 4, 1], [1, 6, 2], [2, 3, 1], [2, 5, 1], [2, 8, 1],
    [3, 1, 1], [3, 3, 2], [3, 6, 1], [4, 2, 1], [4, 5, 1], [4, 7, 2],
    [5, 1, 2], [5, 4, 1], [5, 5, 1], [6, 3, 1], [6, 5, 2], [6, 8, 1],
    [7, 2, 1], [7, 4, 1], [7, 8, 1],
  ] },
  4: { rows: 8, spots: [
    [1, 1, 2], [1, 4, 1], [2, 3, 1], [3, 1, 1], [3, 3, 2], [4, 2, 1],
    [5, 1, 2], [5, 3, 1], [6, 4, 1], [7, 2, 1], [7, 3, 2], [8, 1, 1],
  ] },
  2: { rows: 3, spots: [[1, 1, 2], [3, 1, 1], [3, 2, 1]] },
};

/*
  YEAR is the twelve months; favourites is a list of "month-file" ids. They
  open the exhibition as a chapter of their own, in the order they happened.
*/
export default function mountExhibition(root, YEAR, PEN, favourites) {
  const best = {
    name: "Favourites",
    get photos() {
      const ids = new Set(favourites);
      return YEAR.flatMap((o) => o.photos.filter((p) => ids.has(`${o.folder}-${p.file}`)).map((p) => ({ from: o, ...p })));
    },
  };
  const MONTHS = [best, ...YEAR];
  const $ = (s) => root.querySelector(s);
  const still = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  const last = MONTHS.length - 1;
  const pageTitle = document.title;
  const letterLength = $(".x-letter").textContent.length;
  const stopSound = mountSound(root);
  const stopSky = mountSky($(".x-sky"));

  /* listeners, timers and frames all stop together */
  const off = new AbortController();
  const on = (el, type, fn, opt) => el.addEventListener(type, fn, { ...opt, signal: off.signal });
  const click = (s, fn) => on($(s), "click", fn);
  const after = (fn, ms) => setTimeout(() => off.signal.aborted || fn(), ms);
  const frame = (fn) => requestAnimationFrame(() => off.signal.aborted || fn());

  const open = $(".x-open"), go = $(".x-go"), title = $(".x-ttl"), stage = $(".x-st"), wrap = $(".x-wr"), book = $(".x-bk");
  const prev = $(".x-pv"), next = $(".x-nx");
  const all = $(".x-all"), wall = $(".x-wall"), heading = $(".x-all h2"), bigger = $(".x-zi"), smaller = $(".x-zo");
  const mon = $(".x-mon"), track = $(".x-trk"), row = $(".x-fl"), names = $(".x-nm");
  const views = { gal: $(".x-gal"), all, mon, brd: $(".x-brd") };
  [book, wall, row, names].forEach((e) => e.replaceChildren());
  track.querySelectorAll(".x-sn").forEach((e) => e.remove());

  let month = 0, at = 0, pos = 0, now = "gal", pages = [], shots = [], cards = [];
  let vw = 0, W = 0, H = 0, cardW = 0, turning, introTimer, titleTimer;

  function show(v) {
    now = v;
    Object.entries(views).forEach(([k, e]) => {
      e.classList.toggle("off", k !== v);
      e.inert = k !== v;
    });
  }

  /* ── Exhibition: one month as a folding book ── */

  function openMonth(m, n = 0) {
    const o = MONTHS[m];
    month = m; at = n; pos = n; shots = o.photos;
    document.title = `${o.name} 2026, Collins Nudekor`;
    pages = shots.map((p, i) => {
      const el = make("div", "x-pg"), img = make("img");
      img.alt = p.alt || `Photo ${i + 1}, ${o.name} 2026`;
      img.draggable = false;
      el.append(img);
      return { el, img, src: photoUrl(p.from || o, p.file) };
    });
    book.replaceChildren(...pages.map((p) => p.el));
    size(); controls(); draw(0);
  }

  /* on a phone, the photo sits in the middle of the space it has */
  function fit() {
    if (vw > NARROW) { wrap.style.transform = ""; return; }
    wrap.style.transform = `scale(${clamp((stage.clientHeight - 20) / H, 0.55, 1)})`;
  }

  function controls() {
    const end = at === pages.length - 1;
    prev.disabled = !at;
    const final = end && month === last;
    next.setAttribute("aria-label", !end ? "Next photo" : final ? "Sign the board" : month ? "Next month" : "Choose a month");
    if (month === last && at >= pages.length - 3) getBoard();
    pages.forEach((p, i) => p.el.setAttribute("aria-hidden", i !== at));
    showLike();
  }

  function size() {
    vw = root.clientWidth;
    const vh = root.clientHeight, s = vw <= NARROW, sw = stage.clientWidth, sh = stage.clientHeight;
    /* never wider than 800px, so photos are not stretched past their quality */
    const ph = Math.min(800, sw * (s ? 0.9 : 0.8), ((sh - (s ? 20 : 36)) * 0.75) / 1.055), pad = ph * 0.034;
    W = ph + pad * 2;
    H = ph / 0.75 + pad * 2;
    pages.forEach(({ el }) => { el.style.width = `${W}px`; el.style.height = `${H}px`; el.style.padding = `${pad}px`; });
    fit();
    cardW = Math.min(560, vw * 0.66, vh * 0.66 * 0.75);
    cards.forEach(({ el }) => {
      el.style.width = `${cardW}px`; el.style.height = `${cardW / 0.75}px`;
      el.style.marginLeft = `${-cardW / 2}px`; el.style.marginTop = `${-cardW / 1.5}px`;
    });
  }

  function draw(pull) {
    const dx = W * Math.cos(FOLD), dz = W * Math.sin(FOLD), i0 = Math.floor(pos), u = ease(pos - i0);
    const turn = mix(i0 % 2 ? -1 : 1, i0 % 2 ? 1 : -1, u);
    pages.forEach((p, i) => {
      const d = Math.abs(i - pos), up = i % 2;
      /* only fetch a photo once the visitor is two pages away from it */
      if (!p.img.src && Math.abs(i - at) <= 2) p.img.src = p.src;
      p.el.style.visibility = d > 4 ? "hidden" : "";
      if (d > 4) return;
      p.el.style.transform = `translate3d(${i * dx}px,${-H / 2}px,${up ? -dz : 0}px) rotateY(${up ? -FOLD : FOLD}rad)`;
      p.el.style.setProperty("--sh", clamp(d * 1.25, 0, 0.95));
    });
    book.style.transform = `translateZ(${-pull * W * 0.38}px) rotateX(${-pull * 5}deg) rotateY(${-turn * FOLD}rad) translate3d(${-(pos + 0.5) * dx}px,0,${dz / 2}px)`;
  }

  /* ── Likes ── */

  const like = $(".x-like"), likeCount = $(".x-like span");
  let likes;
  const photoId = () => `${(shots[at].from || MONTHS[month]).folder}-${shots[at].file}`;
  function showLike() {
    like.hidden = !likes;
    if (!likes) return;
    const id = photoId(), on = likes.liked(id), n = likes.count(id);
    like.classList.toggle("on", on);
    like.setAttribute("aria-pressed", on);
    like.setAttribute("aria-label", `Like this photo. ${n} ${n === 1 ? "like" : "likes"}`);
    likeCount.textContent = n || "";
  }
  on(like, "click", () => likes.toggle(photoId(), () => off.signal.aborted || showLike()));
  /* without the database there is simply no heart */
  loadLikes().then((l) => { if (!off.signal.aborted) { likes = l; showLike(); } }, () => {});

  function turnTo(n) {
    if (!title.classList.contains("gone")) return reveal();
    if (n === pages.length && at === n - 1) return !month ? showMonths() : month < last ? begin(month + 1) : showBoard();
    n = clamp(n, 0, pages.length - 1);
    if (n === at) return;
    at = n;
    controls();
    cancelAnimationFrame(turning);
    if (still) { pos = n; draw(0); return; }
    const from = pos, t0 = performance.now(), k = Math.abs(n - pos);
    const dur = Math.min(2600, 1150 + k * 110), pull = Math.min(1, 0.45 + k * 0.12);
    const step = () => {
      const p = clamp((performance.now() - t0) / dur), e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      pos = p < 1 ? mix(from, n, e) : n;
      draw(p < 1 ? Math.sin(p * Math.PI) * pull : 0);
      if (p < 1) turning = frame(step);
    };
    step();
  }

  function settle() {
    cancelAnimationFrame(turning);
    if (still) return draw(0);
    const s = performance.now();
    const step = () => {
      const p = clamp((performance.now() - s) / 2000);
      draw(Math.pow(1 - p, 3) * 1.4);
      if (p < 1) turning = frame(step);
    };
    step();
  }

  /* ── Month title, then the first photo ── */

  function begin(m) {
    if (!MONTHS[m].photos.length) m++; // no favourites chosen yet
    clearTimeout(titleTimer);
    cancelAnimationFrame(turning);
    openMonth(m);
    show("gal");
    title.style.transition = "none";
    title.classList.remove("gone");
    void title.offsetWidth;
    title.style.transition = "";
    const letters = [...MONTHS[m].name.toUpperCase()].map((c, i) => `<b aria-hidden="true" style="--i:${i}">${c}</b>`).join("");
    const strokes = PEN.map((d, k) => `<path pathLength="1" style="--k:${k}" d="${d}"/>`).join("");
    title.innerHTML = `<h2 aria-label="${MONTHS[m].name} 2026">${letters}<svg viewBox="0 0 132 46" aria-hidden="true"><g transform="skewX(-14) translate(10 0)">${strokes}</g></svg></h2>`;
    titleTimer = after(reveal, still ? 1400 : 4000);
  }

  function reveal() {
    if (title.classList.contains("gone")) return;
    clearTimeout(titleTimer);
    title.classList.add("gone");
    settle();
    next.focus({ preventScroll: true });
  }

  /* ── All photos: the whole year, scattered ── */

  let zoom = 1, tiles = [], queue = [], loading = false, shownMonth = -1;

  function layout() {
    const s = vw <= NARROW, n = zoom < 2 ? (s ? 4 : 8) : s ? 2 : 4, pattern = SCATTER[n];
    wall.style.gridTemplateColumns = `repeat(${n},minmax(0,1fr))`;
    wall.classList.toggle("dense", !zoom);
    bigger.disabled = zoom === 2;
    smaller.disabled = zoom === 0;
    let far = 0;
    tiles.forEach((t, i) => {
      const n0 = pattern.spots.length, [r, c, w] = zoom ? pattern.spots[i % n0] : [];
      t.depth = !zoom || w > 1 ? 0 : [0.6, 1, 0][far++ % 3];
      t.el.style.zIndex = t.depth ? 1 : 2;
      t.el.style.gridArea = zoom ? `${r + Math.floor(i / n0) * pattern.rows} / ${c} / span ${w} / span ${w}` : "";
      t.img.sizes = `${Math.round((vw / n) * (w || 1))}px`;
    });
  }

  const eye = new IntersectionObserver((entries) => {
    const seen = entries.map((e) => ({ t: tiles[e.target.dataset.i], hit: e.isIntersecting }));
    /* scrolled past before its turn came: give the place in the queue to others */
    seen.forEach(({ t, hit }) => {
      const k = queue.indexOf(t);
      if (!hit && k >= 0) { queue.splice(k, 1); t.asked = false; }
    });
    seen.filter(({ t, hit }) => hit && !t.asked).sort((a, b) => b.t.depth - a.t.depth || a.t.i - b.t.i)
      .forEach(({ t }) => { t.asked = true; queue.push(t); });
    pump();
  }, { root: all, rootMargin: "0px 0px -6% 0px" });

  function pump() {
    if (loading || !queue.length) return;
    loading = true;
    const t = queue.shift(), show = () => t.el.classList.add("in");
    t.img.srcset = t.srcset;
    t.img.src = t.src;
    t.img.decode().then(show, show);
    after(() => { loading = false; pump(); }, still ? 0 : zoom ? 230 : 80);
  }

  function focus() {
    const h = all.clientHeight, mid = all.scrollTop + h * 0.5, k = zoom === 2 ? 0.6 : 1, drift = vw <= NARROW ? 0.03 : 0.06;
    tiles.forEach(({ el, inner, depth }) => {
      const o = el.offsetTop + el.offsetHeight / 2 - mid;
      if (Math.abs(o) > h * 1.1) return;
      const away = clamp((Math.abs(o) / (h * 0.5) - 0.18) / 0.6);
      const blur = (Math.round(depth * k * (1.5 + away * 5.5) * 2) / 2) * (away > 0 || depth === 1 ? 1 : 0.4);
      inner.style.filter = depth ? `blur(${blur}px) brightness(${1 - depth * 0.38 * (0.45 + away * 0.55)})` : "";
      inner.style.transform = depth && !still ? `translateY(${-o * depth * drift}px) scale(${1 - depth * 0.1})` : "";
    });
  }

  function nearest() {
    const m = all.scrollTop + all.clientHeight * 0.45;
    let best = tiles[0], gap = Infinity;
    tiles.forEach((t) => {
      const o = Math.abs(t.el.offsetTop + t.el.offsetHeight / 2 - m);
      if (o < gap) { gap = o; best = t; }
    });
    return best;
  }

  function label() {
    const t = nearest();
    if (t.m === shownMonth) return;
    shownMonth = t.m;
    heading.style.opacity = 0;
    after(() => { heading.textContent = MONTHS[shownMonth].name; heading.style.opacity = 1; }, still ? 0 : 220);
  }

  function zoomBy(d) {
    const z = clamp(zoom + d, 0, 2);
    if (z === zoom) return;
    const keep = nearest();
    zoom = z;
    wall.classList.add("out");
    after(() => {
      layout();
      all.scrollTop = keep.el.offsetTop + keep.el.offsetHeight / 2 - all.clientHeight * 0.45;
      focus(); label();
      wall.classList.remove("out");
    }, still ? 0 : 330);
  }

  function showAll() {
    if (!tiles.length) {
      YEAR.forEach((o, y) => o.photos.forEach((p, n) => {
        const m = y + 1;
        const el = make("button", "x-ph"), inner = make("div", "d"), img = make("img"), i = tiles.length;
        el.dataset.i = i;
        el.setAttribute("aria-label", p.alt || `Photo ${n + 1} of ${o.name}`);
        img.alt = "";
        inner.append(img);
        el.append(inner);
        on(el, "click", () => { openMonth(m, n); show("gal"); settle(); });
        const from = p.from || o, src = photoUrl(from, p.file, true);
        tiles.push({ el, inner, img, i, m, src, srcset: `${src} 480w, ${photoUrl(from, p.file)} 1200w` });
      }));
      wall.append(...tiles.map((t) => t.el));
      layout();
      tiles.forEach((t) => eye.observe(t.el));
    }
    show("all");
    const m = Math.max(1, month);
    all.scrollTop = m > 1 ? tiles.find((t) => t.m === m).el.offsetTop - all.clientHeight * 0.14 : 0;
    shownMonth = m;
    heading.textContent = MONTHS[m].name;
    focus();
  }

  /* ── Months: scroll sideways ── */

  let mp = 0, gliding = false, dragged = false, grabX = null, grabbed = 0, goal = 0;
  const step = () => root.clientWidth * 0.5;
  const toMonth = (i) => mon.scrollTo({ left: clamp(i, 0, last - 1) * step(), behavior: still ? "auto" : "smooth" });

  track.style.width = `${(last - 1) * 50 + 100}vw`;
  cards = YEAR.map((o, i) => {
    const el = make("button", "x-cd"), img = make("img"), stop = make("i", "x-sn"), name = make("span");
    el.setAttribute("aria-label", `Open ${o.name}`);
    img.alt = "";
    img.draggable = false;
    el.append(img);
    on(el, "click", () => {
      if (dragged) return;
      if (Math.abs(i - mp) > 0.5) toMonth(i);
      else begin(i + 1);
    });
    stop.style.left = `${i * 50}vw`;
    name.textContent = o.name;
    row.append(el); track.append(stop); names.append(name);
    return { el, img, name, src: photoUrl(o, o.cover) };
  });

  function drawMonths() {
    cards.forEach(({ el, img, name, src }, i) => {
      const d = i - mp, q = clamp(d, -1, 1), m = Math.abs(d);
      if (!img.src && m <= 2 && now === "mon") img.src = src;
      el.style.transform = `translate3d(${(q * 0.9 + (d - q) * 0.5) * cardW}px,0,${-Math.min(m, 1) * 300 - Math.max(0, m - 1) * 200}px) rotateY(${-q * 32}deg)`;
      el.style.opacity = clamp(2.1 - m);
      el.style.visibility = m > 2 ? "hidden" : "";
      el.style.zIndex = 20 - Math.round(m * 4);
      img.style.filter = `brightness(${1 - Math.min(m, 1) * 0.68})`;
      name.style.opacity = clamp(1 - m * 2.4);
      name.style.transform = `translateX(${d * 90}px)`;
    });
  }

  function glide() {
    const t = mon.scrollLeft / step(), d = t - mp;
    if (Math.abs(d) < 0.002 || still) { mp = t; gliding = false; }
    else { mp += d * 0.12; frame(glide); }
    drawMonths();
  }

  function showMonths() {
    show("mon");
    mon.style.scrollSnapType = "none";
    mp = Math.max(0, month - 1);
    mon.scrollLeft = mp * step();
    mon.style.scrollSnapType = "";
    drawMonths();
  }

  /* ── Signature board, after the last photo ── */

  let board, from = "gal";
  function getBoard() {
    if (!board) {
      board = Promise.all([import("./board"), load().catch(() => [])]).then(([m, names]) => {
        if (off.signal.aborted) return null;
        const b = m.default(views.brd, { names, add, remove });
        off.signal.addEventListener("abort", b.close);
        return b.ready.then(() => b);
      });
      board.catch(() => { board = null; });
    }
    return board;
  }
  function showBoard() {
    from = now;
    getBoard().then((b) => {
      if (!b || off.signal.aborted) return;
      show("brd");
      b.open();
    }, () => {});
  }

  /* ── Mouse, trackpad, touch and keys ── */

  /* one flick of the wheel is one step, however long the trackpad coasts */
  function wheel(el, fn) {
    let sum = 0, before = 0, lock = 0;
    on(el, "wheel", (e) => {
      if (e.ctrlKey) return;
      e.preventDefault();
      const t = performance.now(), d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 30 : 1);
      if (t - before > 160 || (lock && t - lock > 950 && Math.abs(d) > 50)) { sum = 0; lock = 0; }
      before = t;
      if (lock) return;
      sum += d;
      if (Math.abs(sum) > 28) { lock = t; fn(Math.sign(sum)); }
    }, { passive: false });
  }
  wheel(stage, (d) => turnTo(at + d));
  wheel(mon, (d) => { goal = clamp(Math.round(mp) + d, 0, last - 1); toMonth(goal); });

  let ticking = false;
  on(all, "scroll", () => {
    if (ticking) return;
    ticking = true;
    frame(() => { ticking = false; focus(); label(); });
  }, { passive: true });
  on(mon, "scroll", () => { if (!gliding) { gliding = true; frame(glide); } }, { passive: true });

  on(mon, "pointerdown", (e) => {
    dragged = false;
    if (e.pointerType === "mouse") { grabX = e.clientX; grabbed = Math.round(mp); }
  });
  on(window, "pointermove", (e) => {
    if (grabX !== null && Math.abs(e.clientX - grabX) > 6) { dragged = true; mon.classList.add("drag"); }
  });
  on(window, "pointerup", (e) => {
    if (grabX === null) return;
    const d = (grabX - e.clientX) / cardW;
    grabX = null;
    mon.classList.remove("drag");
    if (dragged) toMonth(grabbed + (Math.abs(d) < 0.12 ? 0 : Math.sign(d) * Math.max(1, Math.round(Math.abs(d)))));
  });

  let startX = null;
  on(stage, "pointerdown", (e) => { startX = e.clientX; });
  on(stage, "pointercancel", () => { startX = null; });
  on(stage, "pointerup", (e) => {
    if (startX === null) return;
    const d = e.clientX - startX;
    startX = null;
    if (Math.abs(d) > 40) return turnTo(at + (d < 0 ? 1 : -1));
    const i = pages.findIndex((p) => p.el.contains(e.target));
    if (i >= 0 && i !== at) turnTo(i);
  });

  on(window, "keydown", (e) => {
    if (!open.classList.contains("gone") || e.metaKey || e.altKey || e.ctrlKey) return;
    if (e.key === "Escape" && now !== "gal") show(now === "brd" ? from : "gal");
    const s = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!s) return;
    if (now === "gal") turnTo(at + s);
    else if (now === "mon") { e.preventDefault(); toMonth(Math.round(mp) + s); }
  });

  on(window, "resize", () => {
    size(); draw(0);
    mon.scrollLeft = Math.round(mp) * step();
    drawMonths(); layout(); focus();
  });

  /* ── Introduction ── */

  function play() {
    clearTimeout(introTimer);
    clearTimeout(titleTimer);
    title.classList.add("gone");
    openMonth(0);
    show("gal");
    views.gal.inert = true;
    open.classList.remove("gone");
    go.textContent = still ? "Begin" : "Skip intro";
    open.getAnimations({ subtree: true }).forEach((a) => { a.cancel(); a.play(); });
    introTimer = after(() => { go.textContent = "Begin"; }, 5200 + 27 * letterLength);
  }

  click(".x-go", () => { clearTimeout(introTimer); open.classList.add("gone"); begin(0); });
  click(".x-again", play);
  on(title, "click", reveal);
  on(prev, "click", () => turnTo(at - 1));
  on(next, "click", () => turnTo(at + 1));
  click(".x-tall", showAll);
  click(".x-tmon", showMonths);
  click(".x-amon", showMonths);
  click(".x-aback", () => show("gal"));
  click(".x-mback", () => show("gal"));
  click(".x-tofav", () => begin(0));
  click(".x-tobrd", showBoard);
  click(".x-bback", () => show(from));
  on(bigger, "click", () => zoomBy(1));
  on(smaller, "click", () => zoomBy(-1));

  play();

  return () => {
    off.abort();
    eye.disconnect();
    stopSound();
    stopSky();
    document.title = pageTitle;
  };
}
