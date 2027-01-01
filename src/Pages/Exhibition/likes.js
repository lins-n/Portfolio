/*
  Likes. The counts are shared by everyone (api/likes.js); which photos this
  visitor liked is remembered in their browser.
*/
const URL = "/api/likes";
const MINE = "365-liked";
const VISITOR = "365-visitor";

const read = (key) => {
  try { return localStorage.getItem(key); } catch { return null; }
};
const write = (key, value) => {
  try { localStorage.setItem(key, value); } catch { /* private window */ }
};
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");

export default async function loadLikes() {
  const r = await fetch(URL);
  if (!r.ok) throw new Error("likes");
  const counts = await r.json();
  const visitor = read(VISITOR) || random();
  write(VISITOR, visitor);
  let mine;
  try { mine = new Set(JSON.parse(read(MINE)) || []); } catch { mine = new Set(); }
  const waiting = new Set();

  const set = (id, on) => {
    if (on) mine.add(id); else mine.delete(id);
    write(MINE, JSON.stringify([...mine]));
  };

  return {
    liked: (id) => mine.has(id),
    count: (id) => Math.max(counts[id] || 0, mine.has(id) ? 1 : 0),
    /* shows at once, then settles on the real count; goes back if it couldn't be saved */
    async toggle(id, changed) {
      if (waiting.has(id)) return;
      waiting.add(id);
      const on = !mine.has(id), before = counts[id] || 0;
      set(id, on);
      counts[id] = Math.max(0, before + (on ? 1 : -1));
      changed();
      try {
        const answer = await fetch(URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, visitor, on }),
        });
        if (!answer.ok) throw new Error("likes");
        counts[id] = (await answer.json()).count;
      } catch {
        set(id, !on);
        counts[id] = before;
      }
      waiting.delete(id);
      changed();
    },
  };
}
