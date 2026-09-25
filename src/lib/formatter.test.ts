import { describe, expect, it } from "vitest";
import { formatDetail, formatPageInfo, formatTable } from "./formatter.js";
import type { Institution } from "../types.js";

function stripAnsi(str: string): string {
  // eslint-disable-next-line no-control-regex
  return str.replace(/\x1b\[[0-9;]*m/g, "");
}

function makeInstitution(overrides: Partial<Institution> = {}): Institution {
  return {
    id: 1,
    name: "Masjid Al-Falah",
    slug: "masjid-al-falah",
    category: "masjid",
    state: "Selangor",
    city: "Shah Alam",
    qrContent: "https://example.com/qr/masjid-al-falah",
    qrImage: null,
    supportedPayment: ["duitnow", "tng"],
    description: null,
    coords: [3.0733, 101.5185],
    ...overrides,
  };
}

describe("formatDetail", () => {
  it("renders name, category, state, city, payments, and qr url (happy path)", () => {
    const output = stripAnsi(formatDetail(makeInstitution()));

    expect(output).toContain("Masjid Al-Falah");
    expect(output).toContain("Category :");
    expect(output).toContain("masjid");
    expect(output).toContain("State    :");
    expect(output).toContain("Selangor");
    expect(output).toContain("City     :");
    expect(output).toContain("Shah Alam");
    expect(output).toContain("Payments :");
    expect(output).toContain("duitnow, tng");
    expect(output).toContain("QR URL   :");
    expect(output).toContain("https://example.com/qr/masjid-al-falah");
  });

  it("shows (none) for a missing qrContent and omits the payments line (edge case)", () => {
    const output = stripAnsi(
      formatDetail(
        makeInstitution({ qrContent: "", supportedPayment: [] }),
      ),
    );

    expect(output).toContain("(none)");
    expect(output).not.toContain("Payments :");
  });

  it("truncates a long qrContent with an ellipsis", () => {
    const longUrl = `https://example.com/${"a".repeat(100)}`;
    const output = stripAnsi(
      formatDetail(makeInstitution({ qrContent: longUrl })),
    );

    expect(output).toContain("…");
    expect(output).not.toContain(longUrl);
  });
});

describe("formatTable", () => {
  it("renders a header, divider, and one row per institution (happy path)", () => {
    const institutions = [
      makeInstitution({ id: 1, name: "Masjid Al-Falah" }),
      makeInstitution({ id: 2, name: "Surau An-Nur", category: "surau" }),
    ];
    const output = stripAnsi(formatTable(institutions));

    expect(output).toContain("Name");
    expect(output).toContain("Category");
    expect(output).toContain("Masjid Al-Falah");
    expect(output).toContain("Surau An-Nur");
    expect(output.split("\n").length).toBeGreaterThanOrEqual(5);
  });

  it("falls back to a no-results message for an empty list (edge case)", () => {
    const output = stripAnsi(formatTable([]));

    expect(output).toBe("  No results found.\n");
  });

  it("renders '-' for an institution with no supported payments", () => {
    const output = stripAnsi(
      formatTable([makeInstitution({ supportedPayment: [] })]),
    );

    const rows = output.split("\n");
    const dataRow = rows.find((r) => r.includes("Masjid Al-Falah"));
    expect(dataRow).toBeDefined();
    expect(dataRow).toContain("-");
  });
});

describe("formatPageInfo", () => {
  it("pluralises 'results' for totals other than one (happy path)", () => {
    const output = stripAnsi(formatPageInfo(1, 20, 42));

    expect(output).toContain("Page 1");
    expect(output).toContain("42 total results");
    expect(output).toContain("limit 20");
  });

  it("uses the singular 'result' when total is exactly one (edge case)", () => {
    const output = stripAnsi(formatPageInfo(1, 20, 1));

    expect(output).toContain("1 total result");
    expect(output).not.toContain("1 total results");
  });
});
