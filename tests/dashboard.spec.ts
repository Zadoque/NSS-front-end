import { test, expect } from "@playwright/test";
import { parseCases } from "../src/features/dashboard/api/sources/apiDataSource";
import { caseColor } from "../src/features/dashboard/components/MapLegend";
import { login } from "./helpers";

const externalBuild = Boolean(process.env.PLAYWRIGHT_BASE_URL);
const apiTestBaseUrl = process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174";

for (const width of [375, 768, 1024, 1440]) {
  test(`navigation, coverage and drawer at ${width}px`, async ({ page }) => {
    test.skip(externalBuild, "Homologação externa usa tests/live-acceptance.spec.ts com token real.");
    await page.setViewportSize({ width, height: 1000 });
    await login(page);
    const areas = page.locator(".geo");
    if (externalBuild) expect(await areas.count()).toBeGreaterThanOrEqual(5);
    else await expect(areas).toHaveCount(5);
    await page.getByRole("button", { name: /^Norte ·/ }).click();
    if (externalBuild) expect(await areas.count()).toBeGreaterThanOrEqual(5);
    else await expect(areas).toHaveCount(5);
    await expect(page.locator(".map-context")).toContainText("Sem registros");
    await page.getByRole("button", { name: /^Sudeste ·/ }).focus();
    await page.keyboard.press("Enter");
    await expect(areas).toHaveCount(4);
    await page.getByRole("button", { name: /^São Paulo ·/ }).click();
    await expect(areas).toHaveCount(4);
    await page.getByRole("button", { name: /^Rio de Janeiro ·/ }).focus();
    await page.keyboard.press("Space");
    await expect(areas).toHaveCount(92);
    if (width >= 1024) await expect(page.locator(".ranking:visible")).toContainText(externalBuild ? /\d+ notificações/ : "120 notificações");
    await page
      .getByRole("button", { name: /^Campos dos Goytacazes ·/ })
      .click();
    await expect(page.locator(".map-context")).toContainText(externalBuild ? /\d+ notificações/ : "120 notificações");
    if (width < 1024) await page.getByRole("tablist", { name: "Visualização do painel" }).getByRole("tab", { name: "Ranking" }).click();
    await expect(page.locator(".ranking:visible")).toContainText(/\d+ notificações/);
    await page.screenshot({ path: `/tmp/nss-rj-${width}.png`, fullPage: true });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBeTruthy();
    if (width < 1024) {
      const mobileTabs = page.getByRole("tablist", { name: "Visualização do painel" });
      await mobileTabs.getByRole("tab", { name: "Mapa" }).dispatchEvent("click");
      await expect(mobileTabs.getByRole("tab", { name: "Mapa" })).toHaveAttribute("aria-selected", "true");
      await mobileTabs.getByRole("tab", { name: "Filtros" }).click();
      await expect(page.locator("#mobile-panel-filters")).toBeVisible();
      await expect(page.locator(".mobile-dashboard-context")).toContainText("Dengue");
      await page.screenshot({ path: `/tmp/nss-mobile-filters-${width}.png` });
    }
    const panel = width < 1024 ? page.locator("#mobile-panel-filters") : page.locator("aside");
    await panel.getByLabel("Mês", { exact: true }).selectOption("2");
    if (width < 1024)
      await page.getByRole("tablist", { name: "Visualização do painel" }).getByRole("tab", { name: "Mapa" }).click();
    if (externalBuild) {
      await expect(page.locator(".map-context")).toContainText(/\d+ notificações|Sem registros/);
    } else {
      await expect(page.locator(".map-context")).toContainText("0 notificações");
    }
    if (width < 1024) await page.getByRole("tablist", { name: "Visualização do painel" }).getByRole("tab", { name: "Ranking" }).click();
    if (!externalBuild) await expect(page.locator(".ranking:visible")).not.toContainText("120 notificações");
    if (width < 1024) await page.getByRole("tablist", { name: "Visualização do painel" }).getByRole("tab", { name: "Mapa" }).dispatchEvent("click");
    await page.getByRole("button", { name: "Brasil", exact: true }).click();
    await expect(areas).toHaveCount(5);
    await page.screenshot({
      path: `/tmp/nss-brazil-${width}.png`,
      fullPage: true,
    });
  });
}

test("zero, missing and invalid API records remain distinct", () => {
  const filters = { disease: "DENG", year: 2026, month: 1 };
  const item = {
    cdUf: "33",
    nmUf: "Rio de Janeiro",
    cdMun: "3301009",
    nmMun: "Campos dos Goytacazes",
    casesTotal: 0,
  };
  expect(
    parseCases({ ...filters, items: [item] }, filters).items[0].casesTotal,
  ).toBe(0);
  expect(parseCases({ ...filters, items: [] }, filters).items).toEqual([]);
  expect(caseColor(0)).not.toBe("#dce2e6");
  expect(() =>
    parseCases({ ...filters, items: [{ ...item, casesTotal: -1 }] }, filters),
  ).toThrow();
  expect(() =>
    parseCases({ ...filters, items: [item, item] }, filters),
  ).toThrow();
  expect(() =>
    parseCases({ ...filters, month: 2, items: [] }, filters),
  ).toThrow();
});

test("aceita cobertura disponível com campos opcionais nulos", () => {
  const request = { disease: "DENG", year: 2024, month: 1 };
  const response = parseCases({
    metric: "notifications",
    geography: "REGION",
    filters: { ...request, sex: null, ageBand: null, municipalityCode: null, districtCode: null, ufCode: null, regionCode: null },
    totalNotifications: 29103,
    coverage: {
      status: "AVAILABLE",
      mappedNotificationsTotal: 29103,
      unmappedNotificationsTotal: 0,
      territorialLevel: null,
      reason: null,
    },
    items: [{ code: "SE", name: "Sudeste", notificationsTotal: 11636, parentDistrictId: null }],
    sourceExtractedAt: "2026-11-15T04:23:07.210862Z",
    addedAt: "2026-11-15T04:26:33.869425Z",
  }, request);

  expect(response.totalNotifications).toBe(29103);
  expect(response.items[0].name).toBe("Sudeste");
  expect(response.coverage.territorialLevel).toBeNull();
});

test("escala de cor dinâmica preserva a ordem de intensidade no recorte", () => {
  const values = [770, 2763, 3133, 5147, 6953];
  const colors = values.map((value) => caseColor(value, 6953));
  expect(new Set(colors).size).toBe(values.length);
  expect(colors[0]).not.toBe(colors.at(-1));
});

test("Todos os meses aceita a resposta agregada do Java", () => {
  const request = { disease: "DENG", year: 2026 as const, month: "ALL" as const };
  const response = parseCases({
    filters: { disease: "DENG", year: 2026, month: null },
    items: [{ code: "3301009", name: "Campos dos Goytacazes", notificationsTotal: 42 }],
    totalNotifications: 42,
    coverage: { status: "AVAILABLE", mappedNotificationsTotal: 42, unmappedNotificationsTotal: 0 },
  }, request);

  expect(response.totalNotifications).toBe(42);
  expect(response.items[0].notificationsTotal).toBe(42);
});

test("touch activation, outside dismissal and cartography error recovery", async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    hasTouch: true,
  });
  const page = await context.newPage();
  let failMap = true;
  await page.route("**/maps/brazil-regions.geojson", (route) =>
    failMap ? route.fulfill({ status: 503, body: "" }) : route.continue(),
  );
  await login(page);
  await expect(page.getByRole("alert")).toContainText(
    "Não foi possível carregar o mapa",
  );
  failMap = false;
  await page.getByRole("button", { name: "Tentar novamente" }).tap();
  await expect(page.locator(".geo")).toHaveCount(5);
  await page.getByRole("button", { name: /^Sudeste ·/ }).tap();
  await expect(page.locator(".geo")).toHaveCount(4);
  await page.screenshot({ path: "/tmp/nss-southeast-375.png", fullPage: true });
  await page.getByRole("button", { name: /^Rio de Janeiro ·/ }).tap();
  await expect(page.locator(".geo")).toHaveCount(92);
  await page.getByRole("tablist", { name: "Visualização do painel" }).getByRole("tab", { name: "Filtros" }).tap();
  await expect(page.locator("#mobile-panel-filters")).toBeVisible();
  await page.getByRole("tablist", { name: "Visualização do painel" }).getByRole("tab", { name: "Mapa" }).tap();
  await expect(page.locator("#mobile-panel-filters")).not.toBeVisible();
  await context.close();
});

... (+160 lines) [see remaining: rtk proxy git show HEAD:tests/dashboard.spec.ts | tail -n +172]
