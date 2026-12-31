import { expect, test } from "@playwright/test";
import { MACHINE_FILES } from "../../src/lib/machine-files";
import { flagships } from "../../src/lib/projects";
import { PERSON_ID } from "../../src/lib/structured-data";
import { machineRoutes, routes } from "./routes";

type Node = Record<string, unknown>;

function jsonLd(html: string): Node[] {
  return [
    ...html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
  ].map((m) => JSON.parse(m[1]) as Node);
}

const meta = (html: string, key: string) =>
  new RegExp(`<meta (?:property|name)="${key}" content="[^"]+"`).test(html);

function pageTypes(route: string): string[] {
  if (route === "/") return ["ProfilePage"];
  if (/^\/work\/[^/]+$/.test(route)) return ["Article", "BreadcrumbList"];
  return ["BreadcrumbList"];
}

/** PNG width and height from the IHDR chunk. */
function pngSize(buf: Buffer): { width: number; height: number } {
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

for (const route of routes) {
  test(`${route} has structured data and link-preview tags`, async ({
    request,
  }) => {
    const html = await (await request.get(route)).text();
    const blocks = jsonLd(html);
    const site = blocks.filter((b) =>
      (b["@graph"] as Node[] | undefined)?.some((n) => n["@id"] === PERSON_ID),
    );
    expect(site).toHaveLength(1);
    const types = blocks.map((b) => b["@type"]).filter(Boolean);
    for (const t of pageTypes(route)) expect(types).toContain(t);
    for (const key of [
      "og:title",
      "og:description",
      "og:image",
      "og:url",
      "twitter:card",
    ])
      expect(meta(html, key), key).toBe(true);
  });
}

for (const route of machineRoutes) {
  test(`${route} is served with its content type`, async ({ request }) => {
    const res = await request.get(route);
    expect(res.status()).toBe(200);
    const type = MACHINE_FILES.find((f) => f.path === route)?.contentType;
    expect(res.headers()["content-type"]).toBe(type);
    expect(res.headers()["content-disposition"]).toBeUndefined();
  });
}

test("link-preview images are 1200×630 PNGs", async ({ request }) => {
  const slug = flagships()[0].slug;
  const html = await (await request.get(`/work/${slug}`)).text();
  const own = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  expect(own).toBe(`https://aryansh.dev/work/${slug}/opengraph-image`);
  for (const path of ["/opengraph-image", `/work/${slug}/opengraph-image`]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(res.headers()["content-type"]).toBe("image/png");
    expect(pngSize(await res.body())).toEqual({ width: 1200, height: 630 });
  }
});

test("an unknown case study has no preview image", async ({ request }) => {
  expect((await request.get("/work/nope/opengraph-image")).status()).toBe(404);
});

test("robots.txt allows crawlers and points at the sitemap", async ({
  request,
}) => {
  const txt = await (await request.get("/robots.txt")).text();
  expect(txt).toContain("Allow: /");
  expect(txt).toContain("Sitemap: https://aryansh.dev/sitemap.xml");
});

test("the sitemap lists every page", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  for (const route of routes)
    expect(xml).toContain(
      `<loc>https://aryansh.dev${route === "/" ? "/" : route}</loc>`,
    );
});
