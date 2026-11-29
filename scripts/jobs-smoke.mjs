const BASE = "http://localhost:3007/api";
async function req(method, path, { token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const text = await res.text(); let json; try { json = JSON.parse(text); } catch { json = text; }
  return { status: res.status, json };
}
(async () => {
  const login = await req("POST", "/auth/login", { body: { email: "platform.admin@d-arrow.local", password: "TempPass123!" } });
  const token = login.json.data.accessToken;
  const jobs = await req("GET", "/platform/jobs", { token });
  console.log("jobs", jobs.status, JSON.stringify(jobs.json?.data?.jobs?.map(j => ({ key: j.key, enabled: j.enabled, lastStatus: j.lastStatus }))));
  const run = await req("POST", "/platform/jobs/trial_expiration/run", { token });
  console.log("run trial_expiration", run.status, JSON.stringify(run.json?.data));
  const runs = await req("GET", "/platform/jobs/runs?limit=5", { token });
  console.log("runs", runs.status, "count", runs.json?.data?.items?.length, "first", JSON.stringify(runs.json?.data?.items?.[0]));
})();