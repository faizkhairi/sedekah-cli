import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listInstitutions, randomInstitution } from "./api.js";
import type { Institution, InstitutionListResponse } from "../types.js";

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
    supportedPayment: ["duitnow"],
    description: null,
    coords: [3.0733, 101.5185],
    ...overrides,
  };
}

function jsonResponse(body: unknown, init: { ok?: boolean; status?: number; statusText?: string } = {}) {
  const ok = init.ok ?? true;
  const status = init.status ?? 200;
  return {
    ok,
    status,
    statusText: init.statusText ?? "OK",
    json: vi.fn().mockResolvedValue(body),
    text: vi.fn().mockResolvedValue(typeof body === "string" ? body : JSON.stringify(body)),
  } as unknown as Response;
}

describe("listInstitutions", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("builds the request URL from params and returns the parsed list (happy path)", async () => {
    const responseBody: InstitutionListResponse = {
      institutions: [makeInstitution()],
      pagination: { page: 1, limit: 20, total: 1, hasMore: false, totalPages: 1 },
    };
    fetchMock.mockResolvedValue(jsonResponse(responseBody));

    const result = await listInstitutions({
      search: "al-falah",
      state: "Selangor",
      category: "masjid",
      limit: 20,
      page: 1,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl] = fetchMock.mock.calls[0] as [string, unknown];
    const url = new URL(calledUrl);
    expect(url.pathname).toBe("/api/institutions");
    expect(url.searchParams.get("search")).toBe("al-falah");
    expect(url.searchParams.get("state")).toBe("Selangor");
    expect(url.searchParams.get("category")).toBe("masjid");
    expect(url.searchParams.get("limit")).toBe("20");
    expect(url.searchParams.get("page")).toBe("1");
    expect(result).toEqual(responseBody);
  });

  it("omits unset params from the query string", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        institutions: [],
        pagination: { page: 1, limit: 20, total: 0, hasMore: false, totalPages: 0 },
      }),
    );

    await listInstitutions({});

    const [calledUrl] = fetchMock.mock.calls[0] as [string, unknown];
    const url = new URL(calledUrl);
    expect(url.searchParams.has("search")).toBe(false);
    expect(url.searchParams.has("state")).toBe(false);
    expect(url.searchParams.has("category")).toBe(false);
    expect(url.searchParams.has("limit")).toBe(false);
    expect(url.searchParams.has("page")).toBe(false);
  });

  it("throws an error with the status code when the API responds with an error (edge case)", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse("not found", { ok: false, status: 404, statusText: "Not Found" }),
    );

    await expect(listInstitutions({ search: "nope" })).rejects.toThrow(/HTTP 404/);
  });
});

describe("randomInstitution", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches from the /random endpoint and returns the institution (happy path)", async () => {
    const institution = makeInstitution({ id: 7, name: "Surau An-Nur" });
    fetchMock.mockResolvedValue(jsonResponse(institution));

    const result = await randomInstitution();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl] = fetchMock.mock.calls[0] as [string, unknown];
    expect(calledUrl).toBe("https://sedekah.je/api/random");
    expect(result).toEqual(institution);
  });

  it("throws when the response body is not valid JSON (edge case)", async () => {
    const badResponse = {
      ok: true,
      status: 200,
      statusText: "OK",
      json: vi.fn().mockRejectedValue(new Error("Unexpected token")),
      text: vi.fn().mockResolvedValue(""),
    } as unknown as Response;
    fetchMock.mockResolvedValue(badResponse);

    await expect(randomInstitution()).rejects.toThrow(
      "Failed to parse API response as JSON",
    );
  });
});
