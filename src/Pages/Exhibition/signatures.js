/*
  The shared board: every visitor sees every name. Kept by api/signatures.js.
  A signature is [name, seed]; the seed fixes the handwriting, so it looks the
  same to everyone. The ids of names signed here are remembered in this browser,
  so that only the person who signed can take one off again.
*/
const URL = "/api/signatures";
const KEY = "365-signed";

const mine = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
};
const keep = (ids) => {
  try { localStorage.setItem(KEY, JSON.stringify(ids)); } catch { /* private window */ }
};

async function call(method, body) {
  const r = await fetch(URL, {
    method,
    headers: body && { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  const answer = await r.json().catch(() => ({ error: "store" }));
  if (!r.ok) throw new Error(answer.error || "store");
  return answer;
}

export const load = () => call("GET");

/* answers the signature's id, or throws "name", "later", "full" or "store" */
export async function add(name, seed) {
  const signed = await call("POST", { name, seed });
  keep([...mine(), signed.id]);
  return signed;
}

export async function remove(id) {
  await call("DELETE", { id });
  keep(mine().filter((i) => i !== id));
}
