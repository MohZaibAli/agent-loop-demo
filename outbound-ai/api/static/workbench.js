/* Outreach workbench: tenant setup, NL -> flow -> chart, test mode, leads inbox. Vanilla JS. */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const fmt$ = (n) => "$" + Number(n || 0).toFixed(3);
const hhmmss = (iso) => (iso || "").slice(11, 19);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const state = { tenant: null, secret: null, flow: null, versions: [], lastTest: null, selectedLead: null, es: null };

/* ---------- auth: tenant id + secret live in sessionStorage; default is the demo tenant ---------- */
function creds() {
  try {
    return { id: sessionStorage.getItem("or.tenant") || "tn_demo", secret: sessionStorage.getItem("or.secret") || "sk_demo_sixflow" };
  } catch { return { id: "tn_demo", secret: "sk_demo_sixflow" }; }
}
function setCreds(id, secret) { try { sessionStorage.setItem("or.tenant", id); sessionStorage.setItem("or.secret", secret); } catch {} }
const H = () => ({ "Content-Type": "application/json", "X-Tenant-Secret": creds().secret });
const api = async (path, opts = {}) => {
  const r = await fetch(path, { headers: H(), ...opts });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.detail || r.statusText);
  return j;
};

/* ---------- tenant ---------- */
async function loadTenant() {
  const { id } = creds();
  const t = await api(`/v1/tenants/${id}`);
  state.tenant = t;
  $("#snippet").textContent = t.snippet;
  $("#tenant-badge").textContent = "tenant=" + t.name;
  $("#i-tenant").textContent = t.id; $("#i-key").textContent = t.public_key;
  $("#t-company").value = t.name; $("#t-agent").value = t.brand.agent_name || "";
  $("#t-offer").value = t.brand.offer || ""; $("#t-origins").value = (t.origins || []).join(", ");
  if (t.flow && !$("#flow-desc").value) $("#flow-desc").value = t.flow.source.split("\n\n[edit")[0];
}
$("#t-save").addEventListener("click", async () => {
  const origins = $("#t-origins").value.split(",").map((s) => s.trim()).filter(Boolean);
  try {
    await api(`/v1/tenants/${creds().id}`, { method: "PATCH", body: JSON.stringify({ origins, agent_name: $("#t-agent").value, offer: $("#t-offer").value }) });
    $("#t-msg").textContent = "✓ saved"; loadTenant();
  } catch (e) { $("#t-msg").textContent = "✕ " + e.message; }
});
$("#copy-snippet").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("#snippet").textContent); $("#copy-snippet").textContent = "Copied ✓"; }
  catch { $("#copy-snippet").textContent = "Select & copy above"; }
  setTimeout(() => ($("#copy-snippet").textContent = "Copy script tag"), 1800);
});
$("#new-tenant").addEventListener("click", async () => {
  const name = prompt("Company name for the new tenant:");
  if (!name) return;
  try {
    const t = await api("/v1/tenants", { method: "POST", body: JSON.stringify({ name }) });
    setCreds(t.id, t.secret_key);
    alert(`Tenant created.\n\nid: ${t.id}\nsecret (shown once, stored in this browser session): ${t.secret_key}`);
    location.reload();
  } catch (e) { alert("could not create tenant: " + e.message); }
});
$$(".callbox .tab").forEach((t) => t.addEventListener("click", () => {
  $$(".callbox .tab").forEach((x) => x.classList.toggle("active", x === t));
  $$(".callbox .stage").forEach((s) => s.classList.toggle("hidden", s.dataset.stage !== t.dataset.tab));
}));

/* ---------- flow ---------- */
async function loadFlow() {
  const d = await api(`/v1/tenants/${creds().id}/flow`);
  $("#nlp-badge").textContent = "nlp=" + d.compiler; $("#i-compiler").textContent = d.compiler;
  const sel = $("#persona");
  if (sel.options.length === 1) for (const [k, label] of Object.entries(d.personas)) { const o = document.createElement("option"); o.value = k; o.textContent = label; sel.appendChild(o); }
  state.versions = d.versions;
  const vs = $("#versions"); vs.innerHTML = "";
  for (const v of d.versions) { const o = document.createElement("option"); o.value = v.version; o.textContent = `v${v.version} · ${v.compiler} · ${hhmmss(v.created_at)}`; vs.appendChild(o); }
  $("#restore").disabled = d.versions.length < 2;
  if (d.flow) setFlow(d.flow);
}
function setFlow(f) {
  state.flow = f;
  const g = f.graph;
  $("#flow-version").textContent = `v${f.version} · ${Object.keys(g.nodes).length} nodes · ${f.compiler}`;
  $("#i-flow").textContent = "v" + f.version; $("#i-nodes").textContent = Object.keys(g.nodes).length;
  $("#chart-title").textContent = g.name.toUpperCase(); $("#chart-meta").textContent = `start=${g.start}`;
  $("#apply-edit").disabled = false; $("#run-test").disabled = false; $("#apply-fix").disabled = false;
  const iss = $("#flow-issues");
  iss.innerHTML = f.issues.length ? f.issues.map((i) => `<div class="issue">✕ ${esc(i)}</div>`).join("") : `<div class="ok">✓ flow is valid: every path reaches an end</div>`;
  $("#flow-sub").textContent = f.issues.length ? `✕ ${f.issues.length} issue(s)` : "✓ VALID";
  $("#flow-sub").style.color = f.issues.length ? "var(--accent)" : "var(--ok)";
  renderChart(g, []);
}
$("#compile").addEventListener("click", async () => {
  const description = $("#flow-desc").value.trim();
  if (description.length < 10) { $("#flow-issues").innerHTML = `<div class="issue">describe the call in at least a sentence</div>`; return; }
  $("#compile").disabled = true; $("#flow-sub").textContent = "● COMPILING"; $("#flow-sub").style.color = "var(--accent)";
  try { setFlow(await api(`/v1/tenants/${creds().id}/flow/compile`, { method: "POST", body: JSON.stringify({ description }) })); await loadFlow(); $("#test-results").innerHTML = ""; }
  catch (e) { $("#flow-issues").innerHTML = `<div class="issue">✕ ${esc(e.message)}</div>`; $("#flow-sub").textContent = "✕ FAILED"; }
  $("#compile").disabled = false;
});
async function applyEdit(instruction, inputEl) {
  if (!instruction) return;
  try {
    setFlow(await api(`/v1/tenants/${creds().id}/flow/edit`, { method: "POST", body: JSON.stringify({ instruction }) }));
    inputEl.value = ""; await loadFlow();
    if (state.lastTest) runTest();
  } catch (e) { $("#flow-issues").innerHTML = `<div class="issue">✕ ${esc(e.message)}</div>`; }
}
$("#apply-edit").addEventListener("click", () => applyEdit($("#flow-edit").value.trim(), $("#flow-edit")));
$("#flow-edit").addEventListener("keydown", (e) => { if (e.key === "Enter") applyEdit($("#flow-edit").value.trim(), $("#flow-edit")); });
$("#apply-fix").addEventListener("click", () => applyEdit($("#fix").value.trim(), $("#fix")));
$("#fix").addEventListener("keydown", (e) => { if (e.key === "Enter") applyEdit($("#fix").value.trim(), $("#fix")); });
$("#restore").addEventListener("click", async () => {
  const v = Number($("#versions").value);
  const full = await api(`/v1/tenants/${creds().id}/flow/version/${v}`);
  try { setFlow(await api(`/v1/tenants/${creds().id}/flow`, { method: "PUT", body: JSON.stringify({ graph: full.graph }) })); await loadFlow(); }
  catch (e) { $("#flow-issues").innerHTML = `<div class="issue">✕ ${esc(e.message)}</div>`; }
});

/* ---------- chart: layered layout, pure SVG ---------- */
function layout(g) {
  const nodes = g.nodes, ids = Object.keys(nodes);
  const level = {}; const q = [[g.start, 0]]; const order = [];
  while (q.length) { const [id, d] = q.shift(); if (!nodes[id] || id in level) continue; level[id] = d; order.push(id); for (const [, t] of succ(nodes[id])) q.push([t, d + 1]); }
  ids.forEach((id) => { if (!(id in level)) { level[id] = Math.max(0, ...Object.values(level)) + 1; order.push(id); } });
  const rows = {}; order.forEach((id) => (rows[level[id]] = rows[level[id]] || []).push(id));
  const W = 176, Hh = 54, GX = 26, GY = 56, pos = {};
  const maxCols = Math.max(...Object.values(rows).map((r) => r.length));
  const totalW = maxCols * (W + GX) + GX;
  for (const [lv, ids2] of Object.entries(rows)) {
    const rowW = ids2.length * (W + GX) - GX; const x0 = (totalW - rowW) / 2;
    ids2.forEach((id, i) => (pos[id] = { x: x0 + i * (W + GX), y: 20 + Number(lv) * (Hh + GY), w: W, h: Hh }));
  }
  return { pos, width: totalW, height: 20 + (Object.keys(rows).length) * (Hh + GY) };
}
function succ(n) { const o = []; if (n.next) o.push(["", n.next]); for (const c of n.cases || []) o.push([c.value, c.next]); if (n.default) o.push(["else", n.default]); return o; }
function renderChart(g, visited, active) {
  const { pos, width, height } = layout(g);
  const vset = new Set(visited || []);
  const vEdges = new Set(); for (let i = 0; i + 1 < (visited || []).length; i++) vEdges.add(visited[i] + ">" + visited[i + 1]);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`;
  svg += `<defs><marker id="arr" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#6B6A66"/></marker></defs>`;
  for (const [id, n] of Object.entries(g.nodes)) for (const [label, t] of succ(n)) {
    if (!pos[t]) continue;
    const a = pos[id], b = pos[t]; const x1 = a.x + a.w / 2, y1 = a.y + a.h, x2 = b.x + b.w / 2, y2 = b.y;
    const back = y2 <= y1; const d = back ? `M${x1},${a.y} C${x1 - 80},${a.y - 40} ${x2 - 80},${y2 - 40} ${x2},${y2}` : `M${x1},${y1} C${x1},${y1 + 28} ${x2},${y2 - 28} ${x2},${y2}`;
    svg += `<path class="e ${vEdges.has(id + ">" + t) ? "visited" : ""}" d="${d}" marker-end="url(#arr)"/>`;
    if (label) svg += `<text class="el" x="${(x1 + x2) / 2 + 4}" y="${(y1 + y2) / 2 - 2}">${esc(label)}</text>`;
  }
  for (const [id, n] of Object.entries(g.nodes)) {
    const p = pos[id]; const cls = `n ${n.type} ${vset.has(id) ? "visited" : ""} ${active === id ? "active" : ""}`;
    const txt = (n.text || (n.type === "branch" ? "on " + n.var : "")).slice(0, 26) + ((n.text || "").length > 26 ? "…" : "");
    svg += `<g class="${cls}" data-id="${esc(id)}"><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"/>` +
      `<text class="badge-type" x="${p.x + 8}" y="${p.y + 14}">${n.type.toUpperCase()}${n.var ? " · " + esc(n.var) : ""}</text>` +
      `<text x="${p.x + 8}" y="${p.y + 31}" font-weight="500">${esc(id)}</text><text class="tt" x="${p.x + 8}" y="${p.y + 46}">${esc(txt)}</text></g>`;
  }
  svg += "</svg>";
  $("#chart").innerHTML = svg;
  $$("#chart .n").forEach((el) => el.addEventListener("click", () => {
    $$("#chart .n").forEach((x) => x.classList.remove("sel")); el.classList.add("sel");
    const id = el.dataset.id; $("#node-detail").classList.remove("hidden");
    $("#node-detail").textContent = JSON.stringify({ id, ...g.nodes[id] }, null, 2);
  }));
}

/* ---------- test mode ---------- */
async function runTest() {
  const persona = $("#persona").value;
  $("#test-sub").textContent = "● RUNNING"; $("#test-sub").style.color = "var(--accent)";
  const res = await api(`/v1/tenants/${creds().id}/flow/test`, { method: "POST", body: JSON.stringify(persona ? { persona } : {}) });
  state.lastTest = res;
  const r = res.result; const results = r.single ? { single: r.single } : r.results;
  $("#test-sub").textContent = r.passed ? "✓ PASSED" : "✕ FAILED"; $("#test-sub").style.color = r.passed ? "var(--ok)" : "var(--accent)";
  $("#i-test").textContent = `v${res.flow_version} · ${r.passed ? "pass" : "fail"}`;
  if (r.coverage) $("#i-cov").textContent = `${r.coverage.length}/${Object.keys(state.flow.graph.nodes).length} nodes`;
  const box = $("#test-results"); box.innerHTML = "";
  let first = true;
  for (const [k, s] of Object.entries(results)) {
    const d = document.createElement("div"); d.className = "result"; d.setAttribute("aria-expanded", first ? "true" : "false");
    d.innerHTML = `<div class="result-head mono"><span>${esc(s.persona)} <span class="muted">→ ${esc(s.outcome)}${s.reason ? " (" + esc(s.reason) + ")" : ""}</span></span><span class="${s.passed ? "pass" : "fail"}">${s.passed ? "✓ PASSED" : "✕ " + s.issues.length + " issue(s)"}</span></div>` +
      `<div class="result-body">${s.turns.map((t) => t.decision ? `<div class="turn decision"><span class="who">BRANCH</span><span>${esc(t.decision)}<span class="nid">[${esc(t.node)}]</span></span></div>` :
        `<div class="turn"><span class="who">${esc(state.tenant.brand.agent_name || "AGENT").toUpperCase()}</span><span>${esc(t.agent)}<span class="nid">[${esc(t.node)}]</span>${t.escalate ? ` <span class="accent">→ ${esc(t.escalate)}</span>` : ""}</span></div>` +
        (t.caller !== undefined ? `<div class="turn caller"><span class="who">CALLER</span><span>${esc(t.caller)}</span></div>` : "")).join("")}` +
      `${s.issues.map((i) => `<div class="issue">✕ ${esc(i)}</div>`).join("")}</div>`;
    d.querySelector(".result-head").addEventListener("click", () => { d.setAttribute("aria-expanded", d.getAttribute("aria-expanded") === "true" ? "false" : "true"); renderChart(state.flow.graph, s.visited, s.visited[s.visited.length - 1]); });
    box.appendChild(d);
    if (first) { renderChart(state.flow.graph, s.visited, s.visited[s.visited.length - 1]); first = false; }
  }
  if (r.unvisited && r.unvisited.length) { const d = document.createElement("div"); d.className = "issues mono"; d.innerHTML = `<div class="issue">○ never visited by any persona: ${esc(r.unvisited.join(", "))}</div>`; box.appendChild(d); }
}
$("#run-test").addEventListener("click", runTest);

/* ---------- leads inbox + live trace (reuses the SSE trace style) ---------- */
async function loadLeads() {
  const d = await api(`/v1/tenants/${creds().id}/leads`).catch(() => ({ leads: [] }));
  $("#i-leads").textContent = d.leads.length;
  const tb = $("#leads-table tbody"); tb.innerHTML = "";
  for (const l of d.leads) {
    const tr = document.createElement("tr"); tr.dataset.id = l.id; tr.dataset.run = l.run_id;
    if (state.selectedLead === l.id) tr.classList.add("sel");
    tr.innerHTML = `<td>${hhmmss(l.created_at)}</td><td>${esc(l.name) || "—"}</td><td>${esc(l.phone)}</td><td title="${esc(l.page)}">${esc((l.page || "").replace(/^https?:\/\/[^/]+/, "") || "—")}</td>` +
      `<td class="st" data-s="${esc(l.status)}">${l.status === "done" ? "✓" : ["failed"].includes(l.status) ? "✕" : "●"} ${esc(l.status.toUpperCase())}</td><td>${esc(l.outcome.result || "")}${l.parent_id ? " · follow-up" : ""}</td><td>${esc(l.run_id || "")}</td>`;
    tr.addEventListener("click", () => { state.selectedLead = l.id; $$("#leads-table tr").forEach((x) => x.classList.remove("sel")); tr.classList.add("sel"); if (l.run_id) watch(l.run_id); });
    tb.appendChild(tr);
  }
  if (!state.selectedLead && d.leads[0] && d.leads[0].run_id) { state.selectedLead = d.leads[0].id; watch(d.leads[0].run_id); }
}
function watch(runId) {
  if (state.es) state.es.close();
  const lane = $("#lanes .lane"); $(".timeline", lane).innerHTML = ""; $(".lane-id", lane).textContent = runId;
  const st = $(".lane-status", lane); st.dataset.state = "running"; st.textContent = "● ACTIVE";
  const es = new EventSource(`/runs/${runId}/events`); state.es = es; const nodes = {};
  const handle = (m) => {
    const ev = JSON.parse(m.data);
    const key = ev.step || "RUN";
    let li = nodes[key];
    if (!li) {
      li = document.createElement("li"); li.className = "node mono"; li.dataset.step = key; li.setAttribute("aria-expanded", "false");
      li.innerHTML = `<div class="node-head"><span class="caret">▸</span><span class="step">${key === "RUN" ? "RUN_FINISHED" : key}</span><span class="sum"></span><span class="ts"></span></div><pre class="payload"></pre>`;
      $(".node-head", li).addEventListener("click", () => li.setAttribute("aria-expanded", li.getAttribute("aria-expanded") === "true" ? "false" : "true"));
      $(".timeline", lane).appendChild(li); nodes[key] = li; li._p = [];
    }
    li._p.push({ type: ev.type, ...ev.data }); $(".payload", li).textContent = JSON.stringify(li._p, null, 2);
    $(".ts", li).textContent = hhmmss(ev.timestamp);
    const d = ev.data || {};
    if (ev.type === "step_start") { li.dataset.state = "active"; $(".sum", li).textContent = d.seconds ? `wait ${d.seconds}s` : d.provider || d.tenant || ""; }
    if (ev.type === "step_payload" && ev.step === "WAIT") $(".sum", li).textContent = `${d.elapsed_s} / ${d.total_s}s`;
    if (ev.type === "step_complete") { li.dataset.state = "done"; $(".sum", li).textContent = d.sid || d.call_id || d.status || d.child_lead_id || "done"; }
    if (ev.type === "step_error") { li.dataset.state = "error"; $(".sum", li).textContent = d.error; }
    if (ev.type === "run_finished") {
      li.classList.add("final"); li.dataset.state = d.status === "completed" ? "done" : "error";
      st.dataset.state = d.status === "completed" ? "complete" : "failed"; st.textContent = d.status === "completed" ? "✓ PASSED" : "✕ " + d.status.toUpperCase();
      $(".sum", li).textContent = `${d.lead_status} · ${fmt$(d.cost_usd)}`; es.close(); loadLeads(); refreshBudget();
    }
  };
  ["step_start", "step_payload", "step_complete", "step_error", "run_finished"].forEach((t) => es.addEventListener(t, handle));
  es.onerror = () => es.close();
}
async function refreshBudget() { const b = await fetch("/budget").then((r) => r.json()); $("#budget-remaining").textContent = fmt$(b.remaining); }
async function refreshMode() { const m = await fetch("/mode").then((r) => r.json()); $("#mode-badge").textContent = m.mode; $("#mode-badge").dataset.mode = m.mode; $("#i-wait").textContent = (m.mode === "MOCK" ? "2" : "15") + "s"; }

(async function init() {
  try { await loadTenant(); await loadFlow(); await loadLeads(); }
  catch (e) {
    $("#snippet").textContent = "✕ " + e.message;
    const id = prompt("Tenant id (e.g. tn_demo):", creds().id);
    const secret = id && prompt("Tenant secret (sk_...):", "");
    if (id && secret) { setCreds(id, secret); location.reload(); }
  }
  refreshBudget(); refreshMode();
  setInterval(() => { if ($("#auto").checked) loadLeads(); }, 4000);
})();
