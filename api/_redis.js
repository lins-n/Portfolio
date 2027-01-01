/* Talks to the Upstash Redis database connected to the project in Vercel. Null if there is none. */
module.exports = function redis() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return async (...command) => {
    const r = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(command) });
    const answer = await r.json();
    if (!r.ok || answer.error) throw new Error(answer.error || r.status);
    return answer.result;
  };
};
