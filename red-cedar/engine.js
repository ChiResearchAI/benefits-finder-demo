/* Matching engine. Plain rules, no AI. The same profile and rules always give the same answer.
   Works in the browser (window.Engine) and in Node (module.exports). */
(function (root) {
  "use strict";

  // Turn a household profile into the facts that rules can use. null means "not answered".
  function facts(p) {
    const m = p.members || [];
    const has = (list, test) => {
      if (list.some((x) => test(x.tribe))) return true;
      return list.some((x) => !x.tribe) ? null : false;
    };
    const adults = m.filter((x) => x.role === "head" || x.role === "spouse");
    const yn = (v) => (v === "yes" ? true : v === "no" ? false : null);
    const num = (v) => (v === "" || v === null || v === undefined || isNaN(v) ? null : Number(v));
    const shut = yn(p.shutoff), basics = yn(p.basics);
    const older = m.some((x) => num(x.age) !== null && Number(x.age) >= 60);
    return {
      residence: p.residence || null,
      months: num(p.months),
      income: num(p.income),
      size: m.length,
      anyNationCitizen: has(m, (t) => t === "nation"),
      anyTribalCitizen: has(m, (t) => t === "nation" || t === "other"),
      headNativeDescent: has(adults, (t) => t === "nation" || t === "other" || t === "ancestry"),
      shortOnBasics: basics,
      urgentNeed: shut === true || basics === true ? true : shut === null || basics === null ? null : false,
      otherTribeAid: yn(p.otherAid),
      priority: older || p.disabled === "yes" ? true : p.disabled === "no" ? false : null,
    };
  }

  function limitFor(table, size) {
    const s = Math.max(1, size);
    if (s <= table.sizes.length) return Number(table.sizes[s - 1]);
    return Number(table.sizes[table.sizes.length - 1]) + (s - table.sizes.length) * Number(table.extra);
  }

  // Returns "met", "unmet" or "unknown" for one condition.
  function check(c, f) {
    const v = f[c.field];
    if (v === null || v === undefined) return "unknown";
    let ok;
    switch (c.op) {
      case "yes": ok = v === true; break;
      case "no": ok = v === false; break;
      case "oneOf": ok = c.value.includes(v); break;
      case "atLeast": ok = v >= Number(c.value); break;
      case "atMost": ok = v <= Number(c.value); break;
      case "atMostBySize": ok = v <= limitFor(c.value, f.size); break;
      default: throw new Error("Unknown rule type: " + c.op);
    }
    return ok ? "met" : "unmet";
  }

  // fit = every condition met. no = at least one failed. ask = something is missing or needs a person.
  function matchProgram(program, f) {
    const checks = program.conditions.map((c) => ({ c, state: check(c, f) }));
    const hardNo = checks.some((x) => x.state === "unmet" && x.c.onUnmet !== "ask");
    const open = checks.some((x) => x.state === "unknown" || (x.state === "unmet" && x.c.onUnmet === "ask"));
    return { program, checks, status: hardNo ? "no" : open || !checks.length ? "ask" : "fit" };
  }

  function match(programs, profile) {
    const f = facts(profile);
    return programs.map((p) => matchProgram(p, f));
  }

  // Compare a rule set with the answers staff agreed for each test household.
  function runTests(programs, tests) {
    const out = [];
    for (const t of tests)
      for (const r of match(programs, t.profile)) {
        const expected = t.expected[r.program.id];
        out.push({ test: t.id, name: t.name, program: r.program.id, programName: r.program.name,
          expected: expected || null, actual: r.status, pass: expected === r.status });
      }
    return out;
  }

  const api = { facts, limitFor, check, matchProgram, match, runTests };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof window !== "undefined" ? window : globalThis);
