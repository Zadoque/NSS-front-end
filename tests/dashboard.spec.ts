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

test("real API mode preserves the selected municipality after leaving Campos", async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_BASE_URL), "Este cenário exige o servidor API local do teste.");
  const municipalRequests: URL[] = [];
  await page.route("**/api/v1/diseases", (route) =>
    route.fulfill({ json: { items: ["DENG"] } }),
  );
  await page.route("**/api/v1/epidemiology/metadata", (route) =>
    route.fulfill({
      json: {
        availableYears: [2026],
        availableMonthsByYear: { "2026": [1, 2] },
        availableMonthsByDiseaseAndYear: { DENG: { "2026": [1, 2] } },
      },
    }),
  );
  await page.route("**/api/v1/epidemiology/**", (route) => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/metadata")) return route.fallback();
    if (url.pathname.endsWith("/municipalities")) {
      municipalRequests.push(url);
      return route.fulfill({
        json: {
          items: [
            { code: "3301009", name: "Campos dos Goytacazes", notificationsTotal: 120 },
            { code: "3302403", name: "Macaé", notificationsTotal: 48 },
          ],
          totalNotifications: 168,
          coverage: { status: "AVAILABLE", mappedNotificationsTotal: 168, unmappedNotificationsTotal: 0 },
        },
      });
    }
    return route.fulfill({
      json: {
        items: [{ code: "CG_DIST_SEDE", name: "Distrito Sede", notificationsTotal: 120 }],
        totalNotifications: 120,
        coverage: { status: "AVAILABLE", mappedNotificationsTotal: 120, unmappedNotificationsTotal: 0 },
      },
    });
  });

  await login(page, apiTestBaseUrl);
  await page.getByRole("button", { name: /^Sudeste ·/ }).click();
  await page.getByRole("button", { name: /^Rio de Janeiro ·/ }).click();
  await expect(page.locator(".ranking:visible")).toContainText("Macaé");
  await page.getByRole("button", { name: /^Campos dos Goytacazes ·/ }).click();
  await expect(page.getByRole("heading", { name: "Distritos de Campos dos Goytacazes" })).toBeVisible();
  await page.getByRole("button", { name: /Voltar para municípios/ }).click();
  await expect(page.locator(".map-card").getByRole("heading", { name: "Rio de Janeiro" })).toBeVisible();
  await expect(page.locator(".ranking:visible")).toContainText("Macaé");
  await page.getByRole("button", { name: /^Macaé ·/ }).click();
  await expect(page.locator(".ranking:visible")).toContainText("120 notificações");
  await page.getByLabel("Município", { exact: true }).selectOption({ label: "Angra dos Reis" });
  await expect(page.locator(".map-context")).toContainText(/notificações|Sem registros/);
  await expect(page.locator(".ranking:visible")).toContainText("120 notificações");
  expect(municipalRequests).not.toHaveLength(0);
  expect(municipalRequests.every((url) => !url.searchParams.has("municipalityCode"))).toBeTruthy();
});

test("continuous wheel and trackpad pinch retain zoom and pan after gesture", async ({ page }) => {
  await login(page);
  const viewport = page.locator(".map-viewport");
  await expect(page.locator(".geo")).toHaveCount(5);
  await viewport.scrollIntoViewIfNeeded();
  const box = (await viewport.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.65, box.y + box.height / 2);
  const transform = page.locator(".rsm-zoomable-group");
  await page.mouse.wheel(0, -20);
  await expect(page.locator(".map-controls")).not.toContainText("Zoom 100%");
  // Sub-step wheel deltas must not round back to the starting scale.
  await page.waitForTimeout(250);
  const first = await transform.getAttribute("transform");
  expect(Number(first?.match(/scale\(([^)]+)\)/)?.[1])).toBeGreaterThan(1);
  await transform.dispatchEvent("wheel", { deltaY: -15, deltaMode: 0, ctrlKey: true, clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 });
  await page.waitForTimeout(250);
  const pinched = await transform.getAttribute("transform");
  expect(Number(pinched?.match(/scale\(([^)]+)\)/)?.[1])).toBeGreaterThan(Number(first?.match(/scale\(([^)]+)\)/)?.[1]));
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2 + 20, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(250);
  const dragged = await transform.getAttribute("transform");
  expect(dragged).not.toBe(pinched);
  await page.waitForTimeout(250);
  await expect(transform).toHaveAttribute("transform", dragged!);
  await page.getByRole("button", { name: "Redefinir zoom" }).click();
  await expect(page.locator(".map-controls")).toContainText("Zoom 100%");
});

test("mobile two-finger pinch changes scale without navigating", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await login(page);
  await expect(page.locator(".geo")).toHaveCount(5);
  await page.locator(".map-viewport").scrollIntoViewIfNeeded();
  const box = (await page.locator(".map-viewport").boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  const cdp = await context.newCDPSession(page);
  const points = (distance: number) => [{ x: x - distance, y, id: 1 }, { x: x + distance, y, id: 2 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: points(30) });
  for (const distance of [40, 50, 60]) {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: points(distance) });
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect(page.locator(".map-controls")).toContainText("Zoom 200%");
  await expect(page.locator(".geo")).toHaveCount(5);
  await context.close();
});

test("fullscreen fallback and ranking on the left on large screens", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error("unsupported"));
  });
  await login(page);
  await page.getByLabel("Região", { exact: true }).selectOption("SE");
  await page.getByLabel("Estado", { exact: true }).selectOption("RJ");
  await expect(page.locator(".ranking:visible")).toBeVisible();
  const ranking = (await page.locator(".ranking:visible").boundingBox())!;
  const map = (await page.locator(".map-card").boundingBox())!;
  expect(ranking.x + ranking.width).toBeLessThan(map.x);
  await page.getByRole("button", { name: "Abrir mapa em tela cheia" }).click();
  await expect(page.locator(".map-expanded")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".map-expanded")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Abrir mapa em tela cheia" })).toBeVisible();
});

test("map can enter and leave fullscreen mode", async ({ page }) => {
  await login(page);
  await page.getByRole("button", { name: /^Sudeste ·/ }).click();
  await page.getByRole("button", { name: /^Rio de Janeiro ·/ }).click();
  const fullscreen = page.getByRole("button", { name: "Abrir mapa em tela cheia" });
  await fullscreen.click();
  await expect(page.getByRole("button", { name: "Sair da tela cheia" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Voltar na navegação do mapa" })).toBeVisible();
  await expect(page.locator(".geographic-map")).toHaveJSProperty("nodeName", "DIV");
  await page.getByRole("button", { name: "Sair da tela cheia" }).click();
  await expect(page.getByRole("button", { name: "Abrir mapa em tela cheia" })).toBeVisible();
});

test("disease filter shows the full name followed by its code", async ({ page }) => {
  await login(page);
  const disease = page.getByLabel("Doença", { exact: true }).first();
  if (externalBuild) {
    await expect(disease.locator("option")).toContainText([
      "Dengue · DENG",
      "Febre maculosa · FMAC",
      "Toxoplasmose congênita · TOXC",
    ]);
  } else {
    await expect(disease.locator("option")).toHaveText([
      "Dengue · DENG",
      "Febre maculosa · FMAC",
      "Toxoplasmose congênita · TOXC",
    ]);
  }
  await expect(disease).toHaveAttribute("title", "Dengue · DENG");
});
