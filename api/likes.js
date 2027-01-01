/*
  Likes on the photos of the 365 exhibition. Runs on Vercel.

    GET                          every count: { "01-31": 12, ... }
    POST { id, visitor, on }     likes or unlikes a photo, answers { count }

  A photo's id is its month and file, as in months.js. visitor is a random id
  kept in the browser, so that one visitor can like a photo only once.
*/
const redis = require("./_redis");

const COUNTS = "365:likes";
const WHO = "365:liked";

function database() {
  const run = redis();
  return run && {
    all: async () => {
      const list = await run("HGETALL", COUNTS);
      const counts = {};
      for (let i = 0; i < list.length; i += 2) counts[list[i]] = Number(list[i + 1]);
      return counts;
    },
    like: async (id, visitor, on) => {
      const changed = await run(on ? "SADD" : "SREM", WHO, `${id}:${visitor}`);
      return changed ? run("HINCRBY", COUNTS, id, on ? 1 : -1) : Number(await run("HGET", COUNTS, id)) || 0;
    },
  };
}

module.exports = async function handler(req, res, local) {
  const store = local || database();
  const answer = (status, body) => { res.status(status).json(body); };
  if (!store) return answer(503, { error: "not set up" });
  try {
    if (req.method === "GET") {
      res.setHeader("Cache-Control", "no-store");
      return answer(200, await store.all());
    }
    if (req.method === "POST") {
      const { id, visitor, on } = req.body || {};
      if (!/^(0[1-9]|1[0-2])-([0-3]\d|4[0-4])$/.test(id) || !/^[\w-]{16,40}$/.test(visitor) || typeof on !== "boolean") return answer(400, { error: "like" });
      return answer(200, { count: Math.max(0, await store.like(id, visitor, on)) });
    }
    return answer(405, { error: "method" });
  } catch (e) {
    console.error("likes:", e.message);
    return answer(500, { error: "store" });
  }
};
