/*
  The shared signature board of the 365 exhibition. Runs on Vercel.

    GET                       everyone's signatures, oldest first: [[name, seed], ...]
    POST   { name, seed }     adds one, answers { name, id }
    DELETE { id }             takes one off again; only its signer knows the id

  Needs an Upstash Redis database connected to the project (Vercel, Storage).
  Vercel then sets KV_REST_API_URL and KV_REST_API_TOKEN by itself.
*/
const crypto = require("crypto");

const LIST = "365:signatures";
const MOST = 5000; // signatures on the board
const PER_HOUR = 20; // signatures from one connection, so a group can pass a phone round

function redis() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const run = async (...command) => {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(command) });
    const answer = await r.json();
    if (!r.ok || answer.error) throw new Error(answer.error || r.status);
    return answer.result;
  };
  return {
    all: () => run("LRANGE", LIST, 0, -1),
    add: (entry) => run("RPUSH", LIST, entry),
    remove: (entry) => run("LREM", LIST, 1, entry),
    size: () => run("LLEN", LIST),
    /* how many times this has happened in the hour */
    count: async (who) => {
      const key = `365:from:${who}`;
      const n = await run("INCR", key);
      if (n === 1) await run("EXPIRE", key, 3600);
      return n;
    },
  };
}

/* anywhere in the name */
const NEVER = /fuck|fvck|shit(?!ta|a$)|cunt|nigg|fagg|bitch|whore|pussy|penis|vagina|hitler|gyimii|ass?hole|bastard|slut/;
/* only as a word of their own, since they sit inside real names */
const ALONE = /(^| )(fuk|fck|shyt|cock|cum|twat|fag|sex|rape|anus|kkk|tits|boobs|arse|ass|wank|wanker|porn|nazi|rapist|kwasia)( |$)/;

function tidy(raw) {
  if (typeof raw !== "string") return "";
  /* letters of any alphabet, and what real names use between them */
  return raw.normalize("NFC").replace(/[^\p{L}\p{M}\p{N} .'’&-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 28);
}
function allowed(name) {
  if (!/\p{L}/u.test(name) || /\d{4}/.test(name.replace(/[ .-]/g, "")) || /www|http|\.(com|net|org|io)\b/i.test(name)) return false;
  const plain = name.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/[013457]/g, (c) => ({ 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t" }[c]));
  const run = plain.replace(/[^\p{L}]/gu, "");
  /* once as written, once with stretched letters closed up */
  return !NEVER.test(run) && !NEVER.test(run.replace(/(.)\1+/gu, "$1")) && !ALONE.test(plain.replace(/[^\p{L} ]/gu, ""));
}

module.exports = async function handler(req, res, local) {
  const store = local || redis();
  const answer = (status, body) => { res.status(status).json(body); };
  if (!store) return answer(503, { error: "not set up" });
  const body = req.body || {};
  try {
    if (req.method === "GET") {
      const list = await store.all();
      res.setHeader("Cache-Control", "no-store");
      return answer(200, list.map((s) => JSON.parse(s).slice(0, 2)));
    }
    if (req.method === "POST") {
      const name = tidy(body.name);
      const seed = Number(body.seed);
      if (!allowed(name) || !Number.isInteger(seed) || Math.abs(seed) > 2 ** 31) return answer(400, { error: "name" });
      const from = String(req.headers["x-real-ip"] || req.headers["x-forwarded-for"] || "").split(",")[0];
      const who = crypto.createHash("sha256").update(`365${from}`).digest("hex").slice(0, 20);
      if ((await store.count(who)) > PER_HOUR) return answer(429, { error: "later" });
      if ((await store.size()) >= MOST) return answer(409, { error: "full" });
      const id = crypto.randomUUID();
      await store.add(JSON.stringify([name, seed, id]));
      return answer(200, { name, id });
    }
    if (req.method === "DELETE") {
      if (typeof body.id !== "string") return answer(400, { error: "id" });
      const entry = (await store.all()).find((s) => JSON.parse(s)[2] === body.id);
      if (entry) await store.remove(entry);
      return answer(200, { removed: Boolean(entry) });
    }
    return answer(405, { error: "method" });
  } catch (e) {
    console.error("signatures:", e.message);
    return answer(500, { error: "store" });
  }
};
