{
"use strict";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clone = (o) => JSON.parse(JSON.stringify(o));
const money = (n) => Number(n).toLocaleString("en-US");
const safeUrl = (u) => (/^https:\/\//.test(u || "") ? u : "");
const framed = window.self !== window.top;
const ICON = {
  fit: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="M6.5 12.5l3.6 3.6 7.4-8" fill="none" stroke="var(--bg)" stroke-width="2.6"/></svg>',
  ask: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l11 11-11 11L1 12z" fill="currentColor"/><path d="M12 6.5v7M12 15.6v2.4" stroke="var(--bg)" stroke-width="2.6"/></svg>',
  no: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M7 12h10" stroke="currentColor" stroke-width="2.6"/></svg>',
};
const blank = () => ({ residence: "", months: "", income: "", shutoff: "", basics: "", otherAid: "", disabled: "", members: [{ role: "head", age: "", tribe: "" }] });

// Each Nation's copy keeps its own rules, tests, wording and history.
const stores = Object.fromEntries(CONFIG.deployments.map((d) => [d.id, {
  live: clone(d), draft: clone(d), second: {}, history: [{ when: new Date().toLocaleString(), who: "Setup", note: "First version loaded", snapshot: clone(d) }],
}]));
let S = stores[CONFIG.deployments[0].id], profile = blank(), useSecond = false, progId = "";
const t = (k) => (useSecond && S.second[k]) || CONFIG.strings[k];
const statusLabel = (r) => r.status === "fit" ? t("fit") : r.status === "no" ? t("nope") : r.checks.some((c) => c.state === "unknown") ? t("ask") : t("check");

/* ---------- Citizen page ---------- */
const radios = (key, legend, opts) => `<fieldset><legend>${esc(legend)}</legend><div class="opts">${opts.map(([v, l]) =>
  `<label><input type="radio" name="${key}" value="${esc(v)}" ${profile[key] === v ? "checked" : ""}>${esc(l)}</label>`).join("")}</div></fieldset>`;
const yn = () => [["yes", t("yes")], ["no", t("no")], ["", t("notSure")]];
const pick = (id, opts, val) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;

function drawForm() {
  const roles = ["head", "spouse", "child", "adult"].map((r) => [r, t(r)]);
  const tribes = [["", t("notSure")], ["nation", S.live.citizenLabel], ["other", t("tOther")], ["ancestry", t("tAncestry")], ["none", t("tNone")]];
  $("form").innerHTML = `<fieldset><legend>${esc(t("people"))}</legend>${profile.members.map((m, i) => `<div class="person" role="group" aria-label="${i + 1}. ${esc(t(m.role))}">
    <div class="field"><label for="a${i}">${esc(t("age"))}</label><input id="a${i}" inputmode="numeric" data-m="${i}" data-k="age" value="${esc(m.age)}"></div>
    <div class="field"><label for="r${i}">${esc(t("role"))}</label>${pick("r" + i, roles, m.role).replace("<select", `<select data-m="${i}" data-k="role"`)}</div>
    <div class="field w"><label for="c${i}">${esc(t("tribe"))}</label>${pick("c" + i, tribes, m.tribe).replace("<select", `<select data-m="${i}" data-k="tribe"`)}</div>
    ${i ? `<button type="button" class="btn link w" data-del="${i}">${esc(t("remove"))}<span> ${i + 1}. ${esc(t(m.role))}</span></button>` : ""}</div>`).join("")}
    <button type="button" class="btn" id="add">${esc(t("addPerson"))}</button></fieldset>
    ${radios("residence", S.live.placeQuestion, S.live.places.concat([["", t("notSure")]]))}
    <div class="field"><label for="months">${esc(t("months"))}</label><p class="hint" id="mh">${esc(t("monthsHint"))}</p><input id="months" inputmode="numeric" data-p="months" aria-describedby="mh" value="${esc(profile.months)}"></div>
    <div class="field"><label for="income">${esc(t("income"))}</label><p class="hint" id="ih">${esc(t("incomeHint"))}</p><input id="income" inputmode="decimal" data-p="income" aria-describedby="ih" value="${esc(profile.income)}"></div>
    ${["shutoff", "basics", "otherAid", "disabled"].map((k) => radios(k, t(k), yn())).join("")}`;
}
const cleanNum = (v) => { const s = String(v).replace(/[$,\s]/g, ""); return s === "" || isNaN(s) || Number(s) < 0 ? "" : Number(s); };

function fill(text, c, f) {
  const limit = c.op === "atMostBySize" ? money(Engine.limitFor(c.value, f.size)) : "";
  return text.replace("{limit}", limit).replace("{size}", f.size).replace("{value}", c.op === "atMostBySize" || Array.isArray(c.value) ? "" : money(c.value ?? 0)).replace("{months}", f.months ?? "");
}
function reasons(r, f) {
  return r.checks.map(({ c, state }) => {
    const text = fill(state === "met" ? c.met : state === "unmet" ? c.unmet : c.ask, c, f);
    return { cls: state === "met" ? "fit" : state === "unknown" || c.onUnmet === "ask" ? "ask" : "no", text };
  }).sort((a, b) => "no ask fit".indexOf(a.cls) - "no ask fit".indexOf(b.cls));
}
const order = { fit: 0, ask: 1, no: 2 };
const ranked = () => Engine.match(S.live.programs, profile).sort((a, b) => order[a.status] - order[b.status]);
const callLine = () => t("call").replace("{name}", S.live.contact.name).replace("{phone}", S.live.contact.phone);

function drawResults() {
  const f = Engine.facts(profile), rs = ranked();
  $("results").innerHTML = rs.map((r) => { const p = r.program, open = r.status !== "no"; return `<article class="card"><p class="st ${r.status}">${ICON[r.status]}${esc(statusLabel(r))}</p>
    <h3>${esc(p.name)}</h3><p>${esc(p.summary)}</p>
    <ul class="why" aria-label="${esc(t("why"))}">${reasons(r, f).map((x) => `<li><span class="${x.cls}">${ICON[x.cls]}</span>${esc(x.text)}</li>`).join("")}</ul>
    ${open && p.staffCheck?.length ? `<p><strong>${esc(t("staffCheck"))}:</strong> ${esc(p.staffCheck.join(" "))}</p>` : ""}
    ${open && p.priority && f.priority ? `<p>${esc(p.priority)}</p>` : ""}
    ${open ? `<p><strong>${esc(t("next"))}:</strong> ${esc(p.next)} ${esc(callLine())}.</p>` : ""}
    ${safeUrl(p.url) ? `<p><a href="${esc(p.url)}">${esc(t("source"))}<span> (${esc(p.name)})</span></a></p>` : ""}</article>`; }).join("");
  const n = {}; rs.forEach((r) => { const l = statusLabel(r); n[l] = (n[l] || 0) + 1; });
  $("live").textContent = Object.entries(n).map(([l, c]) => `${l}: ${c}.`).join(" ");
  if (!$("summary").hidden) drawSummary();
}
function drawSummary() {
  const f = Engine.facts(profile), rs = ranked();
  $("summary").innerHTML = `<h2 tabindex="-1" id="sh">${esc(t("results"))}</h2><p>${esc(callLine())}. ${esc(new Date().toLocaleDateString())}</p>
    ${rs.map((r) => `<h3>${esc(r.program.name)}</h3><p style="margin:0"><strong>${esc(statusLabel(r))}.</strong> ${esc((reasons(r, f).find((x) => x.cls === r.status) || {}).text || "")} ${r.status === "no" ? "" : esc(r.program.next)}</p>`).join("")}
    <p>${esc(t("intro"))}</p><p><strong>Demonstration only.</strong> Not a real service. The household is invented.</p><p class="row noprint">${framed ? "" : `<button type="button" class="btn main" id="doPrint">${esc(t("print"))}</button>`}<button type="button" class="btn" id="sumClose">${esc(t("close"))}</button></p>`;
}
function drawText() {
  $("notice").textContent = S.live.notice || "Every household here is invented.";
  document.querySelectorAll("[data-s]").forEach((e) => (e.textContent = t(e.dataset.s)));
  $("nation").textContent = S.live.name;
  $("preset").innerHTML = S.live.tests.map((x) => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join("") + `<option value="">Start with a blank form</option>`;
}
function loadPreset(id, keep) {
  if (!keep) $("jtext").innerHTML = "";
  const x = S.live.tests.find((h) => h.id === id);
  profile = x ? clone(x.profile) : blank(); $("preset").value = x ? id : ""; drawForm(); drawResults();
}
$("preset").addEventListener("change", (e) => { loadPreset(e.target.value); if (e.target.value) done("household"); });
const setShow = (id, cls, on) => { document.documentElement.classList.toggle(cls, on); $(id).setAttribute("aria-pressed", String(on)); };
$("big").addEventListener("click", () => setShow("big", "big", $("big").getAttribute("aria-pressed") !== "true"));
$("contrast").addEventListener("click", () => setShow("contrast", "hc", $("contrast").getAttribute("aria-pressed") !== "true"));
const journeys = () => CONFIG.deployments.find((d) => d.id === S.live.id)?.journeys || [];
function drawJourneys() {
  $("journeys").hidden = !journeys().length;
  $("jbtns").innerHTML = journeys().map((j) => `<button type="button" class="btn" data-j="${esc(j.id)}">${esc(j.label)}</button>`).join("");
}
$("jbtns").addEventListener("click", (e) => {
  const j = journeys().find((x) => x.id === e.target.dataset.j); if (!j) return;
  loadPreset(j.test, true); if (j.display) { setShow("big", "big", true); setShow("contrast", "hc", true); }
  $("jtext").innerHTML = `<p><strong>${esc(j.label)}.</strong> The answers are filled in below. What to look for:</p><ul>${j.look.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`; done("household");
});

/* ---------- Five-minute test: a task is ticked only by the real action ---------- */
const TASKS = [
  ["household", "Enter a household", "Pick an invented household, follow one person's visit, or type your own.", "#find", "Go to Find help"],
  ["results", "See which programs may fit, and why", "Read the reasons, then choose Make a one-page summary.", "#find", "Go to Find help"],
  ["rule", "Change a program rule", "Under General Assistance, find Months lived there and change 6 to 3. No code is involved.", "#staff", "Go to Staff rules"],
  ["publish", "Test the change, publish it, then undo it", "The test count drops, and publishing is blocked until you accept the new result. Publish it. Then choose Bring back version 1 and publish again.", "#staff", "Go to Staff rules"],
  ["nation", "Switch to another Nation", "Choose Red Cedar Nation under Rules in use. It is fictional, with its own programs, words and history.", "#about", "Go to How it works"],
];
const ticks = new Set();
function drawTasks() {
  $("cprog").textContent = ticks.size === TASKS.length ? "All 5 tasks done. You ran the parts that matter most: matching, reasons, rule changes and a second Nation." : `${ticks.size} of ${TASKS.length} tasks done.`;
  $("tasks").innerHTML = TASKS.map(([id, h, how, to, go]) => `<li><h2>${esc(h)}</h2><p class="st ${ticks.has(id) ? "fit" : "no"}">${ticks.has(id) ? ICON.fit + "Done" : ICON.no + "Not done yet"}</p><p>${esc(how)}</p><p><a href="${to}">${esc(go)}<span> for task: ${esc(h)}</span></a></p></li>`).join("");
}
function done(id) { if (!ticks.has(id)) { ticks.add(id); drawTasks(); } }
$("creset").addEventListener("click", () => { ticks.clear(); undoReady = false; drawTasks(); });
let undoReady = false;
$("form").addEventListener("submit", (e) => e.preventDefault());
$("form").addEventListener("input", (e) => {
  const d = e.target.dataset;
  if (d.m) { profile.members[d.m][d.k] = d.k === "age" ? cleanNum(e.target.value) : e.target.value; }
  else if (d.p) profile[d.p] = cleanNum(e.target.value);
  else if (e.target.type === "radio") profile[e.target.name] = e.target.value;
  drawResults(); done("household");
});
$("form").addEventListener("click", (e) => {
  const del = e.target.closest("[data-del]");
  if (e.target.id === "add") { profile.members.push({ role: "child", age: "", tribe: "" }); drawForm(); drawResults(); $("a" + (profile.members.length - 1)).focus(); }
  else if (del) { profile.members.splice(+del.dataset.del, 1); drawForm(); drawResults(); $("add").focus(); }
});
$("sumBtn").addEventListener("click", () => { $("summary").hidden = false; drawSummary(); done("results"); $("sh").focus(); $("sh").scrollIntoView(); });
$("summary").addEventListener("click", (e) => { if (e.target.id === "sumClose") { $("summary").hidden = true; $("sumBtn").focus(); } if (e.target.id === "doPrint") window.print(); });

/* ---------- Staff page ---------- */
const FIELDS = {
  anyNationCitizen: ["Someone in the home is a citizen of this Nation", "yn"], anyTribalCitizen: ["Someone in the home is a tribal citizen", "yn"],
  headNativeDescent: ["Head of home or spouse is of Native descent", "yn"], residence: ["Where they live", "place"], months: ["Months lived there", "num"],
  income: ["Monthly income", "num"], size: ["People in the home", "num"], shortOnBasics: ["Short of money for basics", "yn"], urgentNeed: ["Urgent need: shut-off notice or short on basics", "yn"],
  otherTribeAid: ["Gets General Assistance from another tribe", "yn"], priority: ["Someone is 60 or older, or has a disability", "yn"],
};
const OPS = { yn: [["yes", "must be yes"], ["no", "must be no"]], place: [["oneOf", "must be one of"]], num: [["atLeast", "must be at least"], ["atMost", "must be at most"], ["atMostBySize", "must be at most, by home size"]] };
const defVal = (op) => op === "oneOf" ? ["reservation"] : op === "atMostBySize" ? { sizes: Array(8).fill(0), extra: 0 } : op === "atLeast" || op === "atMost" ? 0 : undefined;
const prog = () => S.draft.programs.find((p) => p.id === progId) || S.draft.programs[0];
const dirty = () => JSON.stringify(S.draft) !== JSON.stringify(S.live);

function drawEditor() {
  const p = prog(); progId = p.id;
  $("prog").innerHTML = S.draft.programs.map((x) => `<option value="${esc(x.id)}" ${x.id === p.id ? "selected" : ""}>${esc(x.name)}</option>`).join("");
  $("editor").innerHTML = p.conditions.map((c, i) => { const type = FIELDS[c.field][1], id = `k${i}`; return `<section class="cond" aria-labelledby="${id}h"><h3 id="${id}h">Rule ${i + 1}: ${esc(FIELDS[c.field][0])}</h3>
    <p><span class="tag">${c.basis === "published" ? "From a published page" : "Assumption: confirm with the program"}</span> ${safeUrl(c.source) ? `<a href="${esc(c.source)}">Source<span> for rule ${i + 1}</span></a>` : ""}</p>
    <div class="field"><label for="${id}op">This</label>${pick(id + "op", OPS[type], c.op).replace("<select", `<select data-c="${i}" data-k="op"`)}</div>
    ${c.op === "oneOf" ? `<fieldset><legend class="small">Places that count</legend><div class="opts">${S.draft.places.map(([v, l]) => `<label><input type="checkbox" data-c="${i}" data-place="${esc(v)}" ${c.value.includes(v) ? "checked" : ""}>${esc(l)}</label>`).join("")}</div></fieldset>` : ""}
    ${c.op === "atLeast" || c.op === "atMost" ? `<div class="field"><label for="${id}v">Number</label><input id="${id}v" inputmode="decimal" data-c="${i}" data-k="value" value="${esc(c.value)}"></div>` : ""}
    ${c.op === "atMostBySize" ? `<fieldset><legend class="small">Monthly dollar limit by people in the home</legend><div class="sizes">${c.value.sizes.map((n, j) => `<div><label for="${id}s${j}">${j + 1}</label><input id="${id}s${j}" inputmode="decimal" data-c="${i}" data-size="${j}" value="${esc(n)}"></div>`).join("")}<div><label for="${id}x">Each extra</label><input id="${id}x" inputmode="decimal" data-c="${i}" data-size="x" value="${esc(c.value.extra)}"></div></div></fieldset>` : ""}
    <div class="field"><label for="${id}m">Words when it is met</label><input id="${id}m" data-c="${i}" data-k="met" value="${esc(c.met)}"></div>
    <div class="field"><label for="${id}u">Words when it is not met</label><input id="${id}u" data-c="${i}" data-k="unmet" value="${esc(c.unmet)}"></div>
    <div class="field"><label for="${id}a">Words when the answer is missing</label><input id="${id}a" data-c="${i}" data-k="ask" value="${esc(c.ask)}"></div>
    <div class="field"><label for="${id}o">If it is not met</label>${pick(id + "o", [["no", "Show “Probably not right now”"], ["ask", "Send to staff to check"]], c.onUnmet || "no").replace("<select", `<select data-c="${i}" data-k="onUnmet"`)}</div>
    <button type="button" class="btn link" data-rm="${i}">Remove rule ${i + 1}</button></section>`; }).join("") +
    `<div class="cond"><div class="field"><label for="nf">Add a rule about</label>${pick("nf", Object.entries(FIELDS).map(([k, v]) => [k, v[0]]), "months")}</div><button type="button" class="btn" id="addRule">Add rule</button></div>`;
  drawTests();
}
function drawTests() {
  const rows = Engine.runTests(S.draft.programs, S.draft.tests), bad = rows.filter((r) => !r.pass), d = dirty();
  const L = { fit: "May fit", ask: "Needs an answer", no: "Not right now" };
  $("draftState").textContent = d ? "You have a draft. Citizens still see the last published rules." : "No changes. Citizens see these rules.";
  $("tests").innerHTML = `<p><strong class="${bad.length ? "err" : "fit"}">${rows.length - bad.length} of ${rows.length} checks match</strong> across ${S.draft.tests.length} test households.</p>` +
    (bad.length ? `<div class="scroll" tabindex="0" role="region" aria-label="Checks that do not match"><table><thead><tr><th scope="col">Household and program</th><th scope="col">Expected</th><th scope="col">Now</th></tr></thead><tbody>${bad.map((r) => `<tr><td>${esc(r.name)}: ${esc(r.programName)}</td><td>${L[r.expected] || "Not set"}</td><td>${L[r.actual]}</td></tr>`).join("")}</tbody></table></div>
    <p>If these new results are right, accept them. If not, fix the rule.</p><button type="button" class="btn" id="accept">Accept the new results</button>` : "") + "<br>";
  $("publish").disabled = !d || bad.length > 0; $("discard").disabled = !d;
}
function drawHistory() {
  $("history").innerHTML = S.history.map((h, i) => `<li><strong>${esc(h.note)}</strong><br>${esc(h.who)}, ${esc(h.when)}${(h.changes || []).map((c) => `<br>${esc(c)}`).join("")}${i === S.history.length - 1 ? "<br>This is the live version." : ""}${i < S.history.length - 1 ? `<br><button type="button" class="btn link" data-back="${i}">Bring back version ${i + 1}</button>` : ""}</li>`).join("");
}
const show = (c) => c.op === "atMostBySize" ? c.value.sizes.join(", ") + " + " + c.value.extra : Array.isArray(c.value) ? c.value.join(", ") : c.value ?? c.op;
function changes(a, b) {
  const out = [];
  for (const p of b.programs) { const o = a.programs.find((x) => x.id === p.id); if (!o) { out.push("Added program " + p.name); continue; }
    for (const c of p.conditions) { const q = o.conditions.find((x) => x.id === c.id), n = p.name + ", " + FIELDS[c.field][0].toLowerCase();
      if (!q) out.push(n + ": rule added"); else { if (JSON.stringify([q.op, q.value]) !== JSON.stringify([c.op, c.value])) out.push(`${n}: ${show(q)} changed to ${show(c)}`);
        if (q.met !== c.met || q.unmet !== c.unmet || q.ask !== c.ask) out.push(n + ": wording changed"); if ((q.onUnmet || "no") !== (c.onUnmet || "no")) out.push(n + ": result when not met changed"); } }
    for (const q of o.conditions) if (!p.conditions.some((c) => c.id === q.id)) out.push(p.name + ", " + FIELDS[q.field][0].toLowerCase() + ": rule removed"); }
  if (JSON.stringify(a.tests) !== JSON.stringify(b.tests)) out.push("Expected test results updated");
  return out;
}
function drawAll() { drawText(); drawJourneys(); drawForm(); drawResults(); drawEditor(); drawHistory(); drawWords(); drawActivity(); drawSources(); }

$("prog").addEventListener("change", (e) => { progId = e.target.value; drawEditor(); });
$("editor").addEventListener("input", (e) => {
  const d = e.target.dataset; if (d.c === undefined) return; const c = prog().conditions[d.c], v = e.target.value;
  if (d.place) c.value = e.target.checked ? c.value.concat(d.place) : c.value.filter((x) => x !== d.place);
  else if (d.size === "x") c.value.extra = cleanNum(v) || 0; else if (d.size) c.value.sizes[d.size] = cleanNum(v) || 0;
  else if (d.k === "value") c.value = cleanNum(v) || 0;
  else if (d.k === "op") { c.op = v; c.value = defVal(v); if (c.value === undefined) delete c.value; const id = e.target.id; drawEditor(); $(id).focus(); return; }
  else if (d.k === "onUnmet") { if (v === "ask") c.onUnmet = v; else delete c.onUnmet; } else c[d.k] = v;
  drawTests(); if (dirty()) done("rule");
});
$("editor").addEventListener("click", (e) => {
  if (e.target.dataset.rm) { prog().conditions.splice(+e.target.dataset.rm, 1); drawEditor(); $("addRule").focus(); }
  if (e.target.id === "addRule") { const field = $("nf").value, op = OPS[FIELDS[field][1]][0][0], c = { id: "n" + Date.now(), field, op, basis: "assumption", source: "", met: "This rule is met.", unmet: "This rule is not met.", ask: "We need one more answer." };
    const v = defVal(op); if (v !== undefined) c.value = v; prog().conditions.push(c); drawEditor(); $("k" + (prog().conditions.length - 1) + "op").focus(); }
});
$("npAdd").addEventListener("click", () => {
  const name = $("npName").value.trim(); if (!name) { $("npName").focus(); return; }
  progId = "p" + Date.now(); S.draft.programs.push({ id: progId, name, summary: $("npSum").value.trim(), url: "", readOn: "", next: "Contact the program.", staffCheck: [], conditions: [] });
  $("npName").value = $("npSum").value = ""; $("newProg").open = false; drawEditor(); $("nf").focus();
});
$("tests").addEventListener("click", (e) => { if (e.target.id !== "accept") return;
  for (const r of Engine.runTests(S.draft.programs, S.draft.tests)) S.draft.tests.find((x) => x.id === r.test).expected[r.program] = r.actual; drawTests(); $("note").focus(); });
$("publish").addEventListener("click", () => {
  const who = $("who").value.trim(), note = $("note").value.trim();
  if (!who || !note) { $("pubMsg").textContent = "Add your name and what changed before you publish."; $(who ? "note" : "who").focus(); return; }
  const before = S.history.slice(0, -1).some((h) => JSON.stringify(h.snapshot) === JSON.stringify(S.draft)); if (before && undoReady) done("publish"); undoReady = true;
  const ch = changes(S.live, S.draft); S.live = clone(S.draft); S.history.push({ when: new Date().toLocaleString(), who, note, changes: ch, snapshot: clone(S.live) });
  $("note").value = ""; $("pubMsg").textContent = "Published. The Find help page now uses these rules."; drawText(); drawForm(); drawResults(); drawTests(); drawHistory(); drawActivity(); drawSources();
});
$("discard").addEventListener("click", () => { S.draft = clone(S.live); $("pubMsg").textContent = "Draft discarded."; drawEditor(); });
$("history").addEventListener("click", (e) => { const i = e.target.dataset.back; if (i === undefined) return;
  S.draft = clone(S.history[i].snapshot); $("note").value = "Bring back version " + (+i + 1); drawEditor(); $("pubMsg").textContent = "Loaded as a draft. Publish to make it live."; $("note").focus(); });
$("exp").addEventListener("click", () => {
  const text = JSON.stringify({ format: "benefits-finder/1", live: S.live, second: S.second, history: S.history }, null, 1); $("io").value = text;
  if (framed) { $("ioMsg").textContent = "Export is ready below. Select and copy it."; return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = "benefits-finder-export.json"; a.click(); $("ioMsg").textContent = "Export downloaded, and shown below.";
});
function validate(x) {
  if (x?.format !== "benefits-finder/1" || !Array.isArray(x.live?.programs) || !x.live.programs.length || !Array.isArray(x.live.tests) || !Array.isArray(x.live.places) || !x.live.contact) throw 0;
  for (const p of x.live.programs) for (const c of p.conditions) if (!FIELDS[c.field] || !OPS[FIELDS[c.field][1]].some((o) => o[0] === c.op)) throw 0;
  Engine.runTests(x.live.programs, x.live.tests);
}
$("imp").addEventListener("click", () => {
  try { const x = JSON.parse($("io").value); validate(x);
    S.draft = clone(x.live); S.second = Object.fromEntries(Object.entries(x.second || {}).filter(([k]) => k in CONFIG.strings).map(([k, v]) => [k, String(v)]));
    drawEditor(); drawWords(); drawText(); drawForm(); drawResults(); $("ioMsg").textContent = "Loaded as a draft. Test it, then publish."; }
  catch { $("ioMsg").textContent = "That text is not a complete export. Nothing changed."; }
});
function drawWords() { $("words").innerHTML = Object.entries(CONFIG.strings).map(([k, v]) => `<div class="word"><label for="w-${k}">${esc(v)}</label><input id="w-${k}" data-w="${k}" value="${esc(S.second[k] || "")}"></div>`).join(""); }
$("words").addEventListener("input", (e) => { S.second[e.target.dataset.w] = e.target.value; if (useSecond) { drawText(); drawForm(); drawResults(); } });
$("lang").addEventListener("change", (e) => { useSecond = e.target.checked; const v = $("preset").value; drawText(); $("preset").value = v; drawForm(); drawResults(); });
if ($("chr")) $("chr").textContent = Array.from({ length: 86 }, (_, i) => String.fromCodePoint(0x13a0 + i)).join(" ");

/* ---------- Activity page: 200 generated households, same every time ---------- */
function drawActivity() {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, of = (a) => a[Math.floor(rnd() * a.length)];
  const N = 200, count = {}, missing = {}; let complete = 0;
  for (let i = 0; i < N; i++) {
    const kids = Math.floor(rnd() * 4), p = { residence: of(["reservation", "reservation", "reservation", "excluded", "outside", ""]), months: of([2, 5, 8, 24, 90, ""]), income: of([900, 1500, 2200, 3100, 4300, 6500, ""]),
      shutoff: of(["yes", "no", "no"]), basics: of(["yes", "no", "no"]), otherAid: of(["no", "no", "no", "yes"]), disabled: of(["yes", "no", "no"]),
      members: [{ role: "head", age: 20 + Math.floor(rnd() * 60), tribe: of(["nation", "nation", "nation", "other", "none"]) }].concat(Array.from({ length: kids }, () => ({ role: "child", age: Math.floor(rnd() * 18), tribe: "nation" }))) };
    if (p.residence && p.months !== "" && p.income !== "") complete++;
    [["residence", "Where they live"], ["months", "How long they have lived there"], ["income", "Monthly income"]].forEach(([k, l]) => { if (p[k] === "") missing[l] = (missing[l] || 0) + 1; });
    for (const r of Engine.match(S.live.programs, p)) { count[r.program.id] ??= 0; if (r.status === "fit") count[r.program.id]++; }
  }
  const hide = (n) => (n > 0 && n < 10 ? "Fewer than 10" : String(n));
  const bars = (rows) => rows.map(([l, n]) => `<div class="bar"><span>${esc(l)}</span><span>${n > 0 && n < 10 ? "" : `<i style="width:${(n / N) * 100}%"></i>`}</span><strong>${hide(n)}</strong></div>`).join("");
  $("act").innerHTML = `<p class="small">Sample activity from ${N} computer-generated households. These are not real people or real demand.</p>
    <div class="nums"><div><b>${N}</b>profiles started</div><div><b>${complete}</b>with the three key answers filled in</div></div>
    <h2>Households shown “May fit”</h2>${bars(S.live.programs.map((p) => [p.name, count[p.id] || 0]).sort((a, b) => b[1] - a[1]))}
    <h2 style="margin-top:32px">Questions left blank most often</h2>${bars(Object.entries(missing).sort((a, b) => b[1] - a[1]))}
    <p>Counts from 1 to 9 show as “Fewer than 10”, so no one can pick out a family. The Nation would set that number.</p>`;
}
function drawSources() {
  const seen = new Map(); S.live.programs.forEach((p) => { if (safeUrl(p.url)) seen.set(p.url, `${p.name}, program page, read ${p.readOn}`); });
  S.live.programs.forEach((p) => p.conditions.forEach((c) => { if (safeUrl(c.source) && !seen.has(c.source)) seen.set(c.source, (CONFIG.sourceNames || {})[c.source] || c.source); }));
  (S.live.moreSources || []).forEach(([u, l]) => seen.set(u, l));
  const many = CONFIG.deployments.length > 1;
  $("multi").textContent = many ? "The same code runs a second, fictional Nation with its own rules, wording and history. Use the menu below." : "This is a separate copy with its own files, colors, rules and history. It holds nothing from any other Nation.";
  $("depBox").hidden = !many; document.querySelectorAll('a[href="#challenge"]').forEach((x) => (x.hidden = !many));
  $("other").innerHTML = CONFIG.otherCopy ? `<a href="${esc(CONFIG.otherCopy[1])}">${esc(CONFIG.otherCopy[0])}</a>` : "";
  document.querySelectorAll("#limits .own").forEach((x) => x.remove());
  $("limits").insertAdjacentHTML("afterbegin", (CONFIG.deployments.find((d) => d.id === S.live.id)?.limits || []).map((x) => `<li class="own">${esc(x)}</li>`).join(""));
  $("srcs").innerHTML = [...seen].map(([u, l]) => `<li><a href="${esc(u)}">${esc(l)}</a></li>`).join("") || "<li>The fictional Nation's rules are invented.</li>";
}
$("dep").innerHTML = CONFIG.deployments.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join("");
$("dep").addEventListener("change", (e) => { S = stores[e.target.value]; done("nation"); progId = ""; useSecond = false; $("lang").checked = false; $("summary").hidden = true; $("pubMsg").textContent = ""; $("io").value = ""; $("ioMsg").textContent = ""; drawAll(); loadPreset(S.live.tests[0].id); });

/* ---------- Navigation ---------- */
const views = ["find", "challenge", "staff", "activity", "about"];
function route(e) {
  const h = location.hash.slice(1); if (h === "main") return; const v = views.includes(h) ? h : "find";
  views.forEach((x) => ($("v-" + x).hidden = x !== v));
  document.querySelectorAll("nav a").forEach((a) => a.hash === "#" + v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if (e) { const el = $("v-" + v).querySelector("h1"); el.tabIndex = -1; el.focus(); scrollTo(0, 0); }
}
addEventListener("hashchange", route);
drawAll(); drawTasks(); loadPreset(S.live.tests[0].id); route();
}
