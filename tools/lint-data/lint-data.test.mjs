import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

import {
  checkBrands,
  checkCheckedAtOrder,
  checkTariffEnergyBlocks,
  findAttribution,
  findDuplicateEvidence,
  findProcessText,
  lint,
} from "./lint-data.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, "..", "..");
const temps = [];
after(() => {
  for (const d of temps) rmSync(d, { recursive: true, force: true });
});

const canonical = (doc) => JSON.stringify(doc, null, 2) + "\n";

function electricityBlock(extra = {}) {
  return {
    status: "active",
    scope: ["PEN"],
    census_entries: [{ code: "R2-1", status: "active" }],
    census_website: "https://example.com/",
    sells_to_households: "yes",
    unclear_reason: null,
    segments: ["households"],
    prices_url: "https://example.com/luz",
    prices_format: "html",
    prices_include_taxes: false,
    ...extra,
  };
}

function gasBlock(extra = {}) {
  return {
    status: "active",
    census_entries: [
      {
        sifco_code: "1001",
        status: "active",
        registered_at: "2027-03-01",
        deregistered_at: null,
        scope_text: null,
        customer_service_phone: "900123456",
      },
    ],
    census_website: null,
    sells_to_households: "yes",
    unclear_reason: null,
    segments: ["households"],
    prices_url: "https://example.com/gas",
    prices_format: "html",
    prices_include_taxes: false,
    ...extra,
  };
}

function retailer(id, extra = {}) {
  return {
    id,
    name: id.toUpperCase(),
    membership_required: null,
    service_area: null,
    accepting_new_customers: null,
    electricity: electricityBlock(),
    gas: null,
    checked_at: "2026-12-16T16:00:00+01:00",
    evidence: [{ url: "https://example.com/", checked_at: "2026-12-16T15:00:00+01:00", note: "Home page." }],
    ...extra,
  };
}

const electricityTariffTemplate = JSON.parse(
  readFileSync(join(repoRoot, "tariffs", "electricity", "naturgy", "tarifa-noche-luz.json"), "utf8"),
);

function electricityTariff(retailerId, tariffId, extra = {}) {
  return {
    ...structuredClone(electricityTariffTemplate),
    retailer_id: retailerId,
    tariff_id: tariffId,
    ...extra,
  };
}

function gasTariff(retailerId, tariffId, extra = {}) {
  return {
    $schema: "https://raw.githubusercontent.com/ModoValle/data/main/schemas/gas-tariff.schema.json",
    retailer_id: retailerId,
    tariff_id: tariffId,
    name: "Tarifa Gas Hogar",
    url: "https://example.com/gas/hogar",
    segment: "households",
    status: "active",
    pricing_type: "fixed",
    effective_from: "2026-10-01",
    effective_until: null,
    tolls: {
      rl1: {
        fixed_term: 5.05,
        fixed_term_unit: "eur_month",
        variable_term_eur_kwh: 0.0562,
        ex_tax: { fixed_term: 5.05, variable_term_eur_kwh: 0.0562 },
      },
      rl2: {
        fixed_term: 9.8,
        fixed_term_unit: "eur_month",
        variable_term_eur_kwh: 0.0531,
        ex_tax: { fixed_term: 9.8, variable_term_eur_kwh: 0.0531 },
      },
      rl3: null,
    },
    taxes: {
      prices_include_taxes: false,
      includes_vat: false,
      includes_hydrocarbon_tax: false,
      derived: false,
      rates_version: null,
    },
    fees: [
      {
        name: "Meter rental",
        kind: "service_fee",
        amount: 0.58,
        unit: "eur_month",
        tax_regime: "vat_only",
        includes_taxes: false,
        optional: false,
        condition: null,
      },
    ],
    indexed: null,
    flat_fee: null,
    intro_offer: null,
    lock_in: { permanence: false, duration_months: null, exit_penalty: null },
    extras: [],
    bundle: null,
    conditions: null,
    price_notes: [],
    unusual: false,
    unusual_reason: null,
    not_published: [],
    evidence: [
      {
        url: "https://example.com/gas/hogar",
        checked_at: "2026-12-16T15:00:00+01:00",
        quote: null,
        fields: ["/tolls/rl1", "/tolls/rl2"],
      },
    ],
    checked_at: "2026-12-16T16:00:00+01:00",
    ...extra,
  };
}

/** Creates a temporary repository with the real schemas and the given files. */
function makeRepo(files) {
  const dir = mkdtempSync(join(tmpdir(), "lint-data-"));
  temps.push(dir);
  mkdirSync(join(dir, "schemas"));
  for (const s of ["retailer.schema.json", "electricity-tariff.schema.json", "gas-tariff.schema.json"]) {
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
  it("passes valid electricity-only, gas-only, and dual retailer and tariff files", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "retailers/beta.json": retailer("beta", { electricity: null, gas: gasBlock() }),
      "retailers/gamma.json": retailer("gamma", { electricity: electricityBlock(), gas: gasBlock() }),
      "tariffs/electricity/alpha/basic.json": electricityTariff("alpha", "basic"),
      "tariffs/gas/beta/hogar.json": gasTariff("beta", "hogar"),
      "tariffs/electricity/gamma/luz.json": electricityTariff("gamma", "luz"),
      "tariffs/gas/gamma/gas.json": gasTariff("gamma", "gas"),
      "tariffs/gas/.gitkeep": "",
    });
    const r = run(root);
    assert.deepEqual(r.errors, []);
    assert.deepEqual(r.warnings, []);
    assert.deepEqual(r.counts, { retailers: 3, tariffs: 4, electricityTariffs: 2, gasTariffs: 2 });
  });

  it("allows future registered_at dates and duplicate sifco_code across deregistered gas entries", () => {
    const root = makeRepo({
      "retailers/gas-a.json": retailer("gas-a", {
        electricity: null,
        gas: gasBlock({
          status: "deregistered",
          census_entries: [
            {
              sifco_code: "46",
              status: "deregistered",
              registered_at: "2010-01-01",
              deregistered_at: "2018-06-01",
              scope_text: "Mayorista",
              customer_service_phone: null,
            },
          ],
        }),
        checked_at: null,
      }),
      "retailers/gas-b.json": retailer("gas-b", {
        electricity: null,
        gas: gasBlock({
          status: "deregistered",
          census_entries: [
            {
              sifco_code: "46",
              status: "deregistered",
              registered_at: "2027-01-01",
              deregistered_at: "2027-02-01",
              scope_text: null,
              customer_service_phone: null,
            },
          ],
        }),
        checked_at: null,
      }),
    });
    const r = run(root);
    assert.deepEqual(r.errors, []);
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

  it("fails on schema violations (including both electricity and gas null)", () => {
    const root1 = makeRepo({
      "retailers/alpha.json": retailer("alpha", {
        electricity: electricityBlock({ sells_to_households: "maybe" }),
      }),
    });
    assert.match(run(root1).errors.join("\n"), /schema:/);

    const root2 = makeRepo({
      "retailers/alpha.json": retailer("alpha", { electricity: null, gas: null }),
    });
    assert.match(run(root2).errors.join("\n"), /schema:/);
  });

  it("fails when text is stored in a numeric field", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "tariffs/electricity/alpha/basic.json": electricityTariff("alpha", "basic", {
        energy_price_eur_kwh: { p1: "0.15", p2: null, p3: null },
      }),
    });
    assert.match(run(root).errors.join("\n"), /numeric field \/energy_price_eur_kwh\/p1 must be a number or null/);
  });

  it("fails when the file name does not match the id", () => {
    const root = makeRepo({ "retailers/alpha.json": retailer("beta") });
    assert.match(run(root).errors.join("\n"), /does not match id/);
  });

  it("fails when the tariff path does not match tariffs/<energy>/<retailer_id>/<tariff_id>.json", () => {
    const root1 = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "tariffs/alpha/basic.json": electricityTariff("alpha", "basic"),
    });
    assert.match(run(root1).errors.join("\n"), /tariffs\/electricity\/<retailer_id>\/<tariff_id>\.json/);

    const root2 = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "tariffs/electricity/alpha/basic.json": electricityTariff("alpha", "other"),
    });
    assert.match(run(root2).errors.join("\n"), /does not match tariff_id/);
  });

  it("fails when the retailer of a tariff does not exist or lacks the matching energy block", () => {
    const root1 = makeRepo({ "tariffs/electricity/missing/basic.json": electricityTariff("missing", "basic") });
    assert.match(run(root1).errors.join("\n"), /retailers\/missing\.json does not exist/);

    const root2 = makeRepo({
      "retailers/alpha.json": retailer("alpha", { electricity: electricityBlock(), gas: null }),
      "tariffs/gas/alpha/hogar.json": gasTariff("alpha", "hogar"),
    });
    assert.match(run(root2).errors.join("\n"), /has gas: null, so it cannot own a gas tariff/);

    const root3 = makeRepo({
      "retailers/beta.json": retailer("beta", { electricity: null, gas: gasBlock() }),
      "tariffs/electricity/beta/basic.json": electricityTariff("beta", "basic"),
    });
    assert.match(run(root3).errors.join("\n"), /has electricity: null, so it cannot own a electricity tariff/);
  });

  it("fails on exact duplicate entries in evidence[]", () => {
    const entryA = { url: "https://example.com/", checked_at: "2026-12-16T15:00:00+01:00", note: "Home page." };
    const entryB = { note: "Home page.", url: "https://example.com/", checked_at: "2026-12-16T15:00:00+01:00" };
    assert.deepEqual(findDuplicateEvidence({ evidence: [entryA, entryB] }), [1]);

    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha", { evidence: [entryA, entryB] }),
    });
    assert.match(run(root).errors.join("\n"), /duplicate evidence entry at \/evidence\/1/);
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
      {
        url: "https://example.com/",
        checked_at: "2026-12-16T15:00:00Z",
        note: "Daily check. Recheck with a browser visit; curl and the web reader failed.",
      },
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
      "tariffs/electricity/alpha/basic.json": electricityTariff("alpha", "basic", {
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
    assert.deepEqual(findProcessText({ electricity_prices_url: "https://example.com/curl/browser" }), []);
    assert.deepEqual(findProcessText({ gas_prices_url: "https://example.com/curl/browser" }), []);
  });
});

describe("changed files from git", () => {
  it("treats newly introduced findings in modified retailers as strict, while keeping unchanged legacy findings as warnings", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "retailers/legacy.json": legacyOf("legacy"),
    });
    const git = (...args) =>
      execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args], {
        cwd: root,
        stdio: "pipe",
      });
    git("init", "-q");
    git("add", ".");
    git("commit", "-q", "-m", "base");
    const base = git("rev-parse", "HEAD").toString().trim();

    // Introduce new process text in alpha.json, and make an unrelated structural edit to legacy.json
    writeFileSync(join(root, "retailers", "alpha.json"), canonical(legacyOf("alpha")));
    writeFileSync(
      join(root, "retailers", "legacy.json"),
      canonical({ ...legacyOf("legacy"), accepting_new_customers: true }),
    );
    git("commit", "-q", "-am", "change");

    const r = run(root, { baseRef: base });
    assert.equal(r.errors.length, 1);
    assert.match(r.errors[0], /retailers\/alpha\.json/);
    assert.equal(r.warnings.length, 1);
    assert.match(r.warnings[0], /retailers\/legacy\.json/);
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
    { name: "Alpha", website: "https://example.com/", electricity_prices_url: "https://example.com/prices" },
    { name: "Chippio", website: null },
  ];

  it("passes a multi-brand retailer and tariffs that name one of its brands, null or no brand", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha", { brands }),
      "tariffs/electricity/alpha/one.json": electricityTariff("alpha", "one", { brand: "Chippio" }),
      "tariffs/electricity/alpha/two.json": electricityTariff("alpha", "two", { brand: null }),
      "tariffs/electricity/alpha/three.json": electricityTariff("alpha", "three"),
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
      "tariffs/electricity/alpha/one.json": electricityTariff("alpha", "one", { brand: "Chipio" }),
    });
    assert.match(run(root).errors.join("\n"), /is not one of the brands/);
  });

  it("fails when a tariff has a brand but its retailer lists no brands", () => {
    const root = makeRepo({
      "retailers/alpha.json": retailer("alpha"),
      "tariffs/electricity/alpha/one.json": electricityTariff("alpha", "one", { brand: "Chippio" }),
    });
    assert.match(run(root).errors.join("\n"), /lists no brands/);
  });

  it("checks brands and energy blocks directly via exported helpers", () => {    assert.equal(checkBrands([], []).length, 0);
    assert.equal(checkTariffEnergyBlocks([], []).length, 0);
  });
});
