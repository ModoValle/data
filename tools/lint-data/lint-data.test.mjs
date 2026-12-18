import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import { checkBrands, checkCheckedAtOrder, findAttribution, findProcessText, lint } from "./lint-data.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..", "..");
const temps = [];
after(() => {
  for (const d of temps) rmSync(d, { recursive: true, force: true });
});

const canonical = (doc) => JSON.stringify(doc, null, 2) + "\n";

function retailer(id, extra = {}) {
  return {
    id,
    name: id.toUpperCase(),
    census_entries: [{ code: "R2-1", status: "active" }],
    sells_to_households: "yes",
    unclear_reason: null,
    checked_at: "2026-12-16T16:00:00+01:00",
    segments: [],
    membership_required: null,
    service_area: null,
    accepting_new_customers: null,
    evidence: [{ url: "https://example.com/", checked_at: "2026-12-16T15:00:00+01:00", note: "Home page." }],
    ...extra,
  };
}

const tariffTemplate = JSON.parse(
  readFileSync(join(repoRoot, "tariffs", "naturgy", "tarifa-noche-luz.json"), "utf8"),
);

function tariff(retailerId, tariffId, extra = {}) {
  return { ...structuredClone(tariffTemplate), retailer_id: retailerId, tariff_id: tariffId, ...extra };
}

/** Creates a temporary repository with the real schemas and the given files. */
function makeRepo(files) {
  const dir = mkdtempSync(join(tmpdir(), "lint-data-"));
  temps.push(dir);
  mkdirSync(join(dir, "schemas"));
  for (const s of ["retailer.schema.json", "tariff.schema.json"]) {
    writeFileSync(join(dir, "schemas", s), execFileSync("cat", [join(repoRoot, "schemas", s)]));
  }
  for (const [rel, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), typeof content === "string" ? content : canonical(content));
  }
  return dir;
}

const run = (root, opts = {}) => lint({ root, baseRef: null, changedFiles: null, strictAll: false, ...opts });

describe("valid files", () => {
  it("passes valid retailer and tariff files", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "tariffs/alpha/basic.json": tariff("alpha", "basic"),
    });
    const r = run(root);
    assert.deepEqual(r.errors, []);
    assert.deepEqual(r.warnings, []);
    assert.deepEqual(r.counts, { retailers: 1, tariffs: 1 });
  });

  it("passes every file on the current repository with no errors", () => {
    const r = run(repoRoot);
    assert.deepEqual(r.errors, []);
    assert.equal(r.counts.retailers + r.counts.tariffs > 0, true);
  });
});

describe("strict rules on every file", () => {
  it("fails on malformed JSON", () => {
    const root = makeRepo({ "retailers/alpha.json": '{ "id": "alpha",\n' });
    assert.match(run(root).errors.join("\n"), /invalid JSON/);
  });

  it("fails on unexpected non-JSON files", () => {
    const root = makeRepo({ "retailers/alpha.json": retailer("alpha"), "retailers/notes.txt": "x\n" });
    assert.match(run(root).errors.join("\n"), /unexpected non-JSON file/);
  });

  it("fails on schema violations", () => {
    const root = makeRepo({ "retailers/alpha.json": retailer("alpha", { sells_to_households: "maybe" }) });
    assert.match(run(root).errors.join("\n"), /schema:/);
  });

  it("fails when text is stored in a numeric field", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "tariffs/alpha/basic.json": tariff("alpha", "basic", {
        energy_price_eur_kwh: { p1: "0.15", p2: null, p3: null },
      }),
    });
    assert.match(run(root).errors.join("\n"), /numeric field \/energy_price_eur_kwh\/p1 must be a number or null/);
  });

  it("fails when the file name does not match the id", () => {
    const root = makeRepo({ "retailers/alpha.json": retailer("beta") });
    assert.match(run(root).errors.join("\n"), /does not match id/);
  });

  it("fails when the tariff path does not match retailer_id and tariff_id", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "tariffs/alpha/basic.json": tariff("alpha", "other"),
    });
    assert.match(run(root).errors.join("\n"), /does not match tariff_id/);
  });

  it("fails when the retailer of a tariff does not exist", () => {
    const root = makeRepo({ "tariffs/missing/basic.json": tariff("missing", "basic") });
    assert.match(run(root).errors.join("\n"), /retailers\/missing\.json does not exist/);
  });

  it("fails on non-canonical formatting", () => {
    const root = makeRepo({ "retailers/alpha.json": JSON.stringify(retailer("alpha"), null, 4) + "\n" });
    assert.match(run(root).errors.join("\n"), /formatting: not canonical/);
  });

  it("fails on a missing trailing newline, CRLF, BOM and trailing whitespace", () => {
    const doc = canonical(retailer("alpha"));
    const cases = {
      "no newline": doc.slice(0, -1),
      crlf: doc.replace(/\n/g, "\r\n"),
      bom: "\uFEFF" + doc,
      trailing: doc.replace("{\n", "{ \n"),
    };
    for (const [name, content] of Object.entries(cases)) {
      const root = makeRepo({ "retailers/alpha.json": content });
      assert.match(run(root).errors.join("\n"), /formatting:/, name);
    }
  });

  it("fails on attribution to automated tools or assistants, even in legacy retailers", () => {
    for (const text of ["Checked by an AI agent.", "Summary written by a subagent.", "Answer from an LLM."]) {
      const root = makeRepo({
        "retailers/alpha.json": retailer("alpha", {
          evidence: [{ url: "https://example.com/", note: text }],
        }),
      });
      assert.match(run(root).errors.join("\n"), /attribution/, text);
    }
  });

  it("does not flag retailer names or copy that mention agents", () => {
    assert.deepEqual(findAttribution({ name: "AE3000 AGENT COMERCIALITZADOR, S.L." }), []);
    assert.deepEqual(findAttribution({ note: "'AGENTE DEL MERCADO ELÉCTRICO'" }), []);
    assert.deepEqual(findAttribution({ note: "sales through agents" }), []);
    assert.deepEqual(findAttribution({ note: "home automation installation" }), []);
  });
});

describe("checked_at ordering and process text", () => {
  const legacyRetailer = retailer("alpha", {
    checked_at: "2026-12-16T13:00:00+01:00",
    evidence: [
      { url: "https://example.com/", checked_at: "2026-12-16T15:00:00Z", note: "Daily check. Recheck with a browser visit; curl and the web reader failed." },
    ],
  });

  it("compares timestamps as instants across offsets", () => {
    assert.equal(
      checkCheckedAtOrder({
        checked_at: "2026-12-16T15:30:00+01:00",
        evidence: [{ checked_at: "2026-12-16T14:00:00Z" }],
      }),
      null,
    );
    assert.match(
      checkCheckedAtOrder({
        checked_at: "2026-12-16T14:30:00+01:00",
        evidence: [{ checked_at: "2026-12-16T14:00:00Z" }],
      }),
      /earlier/,
    );
  });

  it("only warns on an untouched legacy retailers/ file", () => {
    const root = makeRepo({ "retailers/alpha.json": legacyRetailer });
    const r = run(root, { changedFiles: [] });
    assert.deepEqual(r.errors, []);
    assert.equal(r.warnings.length, 2);
    assert.deepEqual(r.legacy, { checkedAt: 1, processText: 1 });
  });

  it("fails on a changed retailers/ file", () => {
    const root = makeRepo({ "retailers/alpha.json": legacyRetailer });
    const r = run(root, { changedFiles: ["retailers/alpha.json"] });
    assert.equal(r.errors.length, 2);
    assert.deepEqual(r.warnings, []);
  });

  it("fails on tariffs/ even when unchanged", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "tariffs/alpha/basic.json": tariff("alpha", "basic", {
        checked_at: "2026-12-16T13:00:00+01:00",
        conditions: "Team-internal note.",
      }),
    });
    const r = run(root, { changedFiles: [] });
    assert.equal(r.errors.length, 2);
  });

  it("makes every file strict with --strict-all", () => {
    const root = makeRepo({ "retailers/alpha.json": legacyRetailer });
    assert.equal(run(root, { strictAll: true }).errors.length, 2);
  });

  it("detects the forbidden process phrases", () => {
    const phrases = [
      "Daily check",
      "Recheck on Monday",
      "Browser visit",
      "Team-internal",
      "internal note",
      "timeout with curl",
      "read with the web reader",
      "headless browser",
      "prices rendered with a script",
      "the page returned 403",
      "HTTP 404",
      "status code",
      "retried later",
      "Retry: redirect",
      "robots.txt disallows it",
      "Cloudflare challenge",
      "loaded by JavaScript",
      "TLS error",
      "not in the static HTML",
      "to be checked",
      "page copy",
      "CSV column",
      "taxes_included not_published",
      "Playwright",
      "Puppeteer",
      "scraped",
    ];
    for (const p of phrases) assert.ok(findProcessText({ note: p }).length > 0, p);
  });

  it("allows 'read with a browser' but blocks other browser mentions", () => {
    for (const p of ["Page read with a browser 2026-12-18.", "Read with a browser on 2026-12-16."]) {
      assert.deepEqual(findProcessText({ conditions: p }), [], p);
    }
    for (const p of [
      "Browser visit",
      "headless browser",
      "The census website does not respond (curl, browser and web reader).",
      "The website returns 403 to curl and to the browser.",
      "rendered with a browser",
      "Reviewed with a headless browser",
    ]) {
      assert.ok(findProcessText({ note: p }).some((f) => f.label === "browser" || f.label === "headless"), p);
    }
  });

  it("allows descriptions of embedded page data but blocks diagnostic HTML and TLS wording", () => {
    for (const p of [
      "Period prices are in the price data embedded in the HTML of https://www.energianufri.com/es/tarifas-luz.",
      "Prices embedded in the HTML of the tariff page.",
    ]) {
      assert.deepEqual(findProcessText({ conditions: p }), [], p);
    }
    assert.deepEqual(findProcessText({ prices_format: "html" }), []);
    for (const p of [
      "not in the static HTML",
      "without any price in the HTML (0 symbols)",
      "no text in the HTML",
      "raw HTML",
      "HTML body",
      "HTML source",
      "in the HTML response",
    ]) {
      assert.ok(findProcessText({ note: p }).some((f) => f.label === "HTML" || f.label === "static HTML"), p);
    }
    assert.deepEqual(findProcessText({ note: "TLS is mentioned" }), []);
    for (const p of [
      "TLS error",
      "TLS handshake failed",
      "TLS certificate not valid",
      "TLS connection closed",
      "tls_handshake_failure",
    ]) {
      assert.ok(findProcessText({ note: p }).some((f) => f.label === "TLS"), p);
    }
  });

  it("does not flag Spanish words or schema values", () => {
    assert.deepEqual(findProcessText({ note: "una retribución estable en forma de cuota fija" }), []);
    assert.deepEqual(findProcessText({ type: "not_published" }), []);
    assert.deepEqual(findProcessText({ prices_format: "html" }), []);
    assert.deepEqual(findProcessText({ url: "https://example.com/curl/browser" }), []);
  });
});

describe("changed files from git", () => {
  it("treats files modified since the base revision as strict", () => {
    const root = makeRepo({ "retailers/alpha.json": retailer("alpha") });
    const git = (...args) =>
      execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args], {
        cwd: root,
        stdio: "pipe",
      });
    git("init", "-q");
    git("add", ".");
    git("commit", "-q", "-m", "base");
    const base = git("rev-parse", "HEAD").toString().trim();
    writeFileSync(join(root, "retailers", "alpha.json"), canonical(legacyOf("alpha")));
    git("commit", "-q", "-am", "change");
    assert.deepEqual(run(root, { baseRef: base }).errors.length, 1);
    assert.deepEqual(run(root, { baseRef: "HEAD" }).errors, []);
  });
});

function legacyOf(id) {
  return retailer(id, {
    evidence: [{ url: "https://example.com/", checked_at: "2026-12-16T15:00:00+01:00", note: "Browser visit." }],
  });
}

describe("multi-brand retailers", () => {
  const brands = [
    { name: "Alpha", website: "https://example.com/", prices_url: "https://example.com/prices" },
    { name: "Chippio", website: null },
  ];

  it("passes a multi-brand retailer and tariffs that name one of its brands, null or no brand", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha", { brands }),
      "tariffs/alpha/one.json": tariff("alpha", "one", { brand: "Chippio" }),
      "tariffs/alpha/two.json": tariff("alpha", "two", { brand: null }),
      "tariffs/alpha/three.json": tariff("alpha", "three"),
    });
    const r = run(root);
    assert.deepEqual(r.errors, []);
  });

  it("fails on duplicate brand names within a retailer, exactly or differing in case or spaces", () => {
    for (const dup of ["Chippio", "chippio", " Chippio "]) {
      const root = makeRepo({
        "retailers/alpha.json": retailer("alpha", { brands: [...brands, { name: dup, website: null }] }),
      });
      assert.match(run(root).errors.join("\n"), /duplicate brand name/);
    }
  });

  it("fails when a tariff brand is not one of the retailer's brands", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha", { brands }),
      "tariffs/alpha/one.json": tariff("alpha", "one", { brand: "Chipio" }),
    });
    assert.match(run(root).errors.join("\n"), /is not one of the brands/);
  });

  it("fails when a tariff has a brand but its retailer lists no brands", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "tariffs/alpha/one.json": tariff("alpha", "one", { brand: "Chippio" }),
    });
    assert.match(run(root).errors.join("\n"), /lists no brands/);
  });

  it("fails on schema violations in brands and brand", () => {
    const bad = makeRepo({
      "retailers/alpha.json": retailer("alpha", {
        brands: [{ name: "Chippio", website: null, id: "chippio" }],
      }),
    });
    assert.match(run(bad).errors.join("\n"), /schema:/);
    const badTariff = makeRepo({
      "retailers/alpha.json": retailer("alpha", { brands }),
      "tariffs/alpha/one.json": tariff("alpha", "one", { brand: "" }),
    });
    assert.match(run(badTariff).errors.join("\n"), /schema:/);
  });

  it("checkBrands matches tariff brands exactly, including case", () => {
    const errors = checkBrands(
      [{ rel: "retailers/alpha.json", doc: { id: "alpha", brands } }],
      [{ rel: "tariffs/alpha/one.json", doc: { retailer_id: "alpha", brand: "chippio" } }],
    );
    assert.equal(errors.length, 1);
  });
});
