import { expect, test } from "@playwright/test";

const api = process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174";

test("mapa humano consulta dados agregados anonimamente sem token nem cookie", async ({ page }) => {
  const analyticsRequests: { path: string; authorization: string | undefined; cookie: string | undefined }[] = [];
  await page.route("**/api/v1/**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/v1/auth/refresh") return route.fulfill({ status: 401, json: {} });
    analyticsRequests.push({ path, authorization: route.request().headers().authorization, cookie: route.request().headers().cookie });
    if (path === "/api/v1/diseases") return route.fulfill({ json: { items: ["DENG"] } });
    if (path === "/api/v1/epidemiology/metadata") return route.fulfill({ json: { availableYears: [2026], availableMonthsByYear: { "2026": [1] }, availableMonthsByDiseaseAndYear: { DENG: { "2026": [1] } }, publicationFingerprint: "public-fixture" } });
    if (path === "/api/v1/epidemiology/region") return route.fulfill({ json: { items: [{ code: "SE", name: "Sudeste", notificationsTotal: 12 }], totalNotifications: 12, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 12, unmappedNotificationsTotal: 0 } } });
    return route.fulfill({ status: 404, json: {} });
  });

  await page.goto(`${api}/mapa`);
  await expect(page).toHaveURL(/\/mapa$/);
  await expect(page.getByRole("heading", { name: "Um olhar sobre o território" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Notificações por região" })).toBeVisible();
  expect(analyticsRequests.map(request => request.path)).toEqual(expect.arrayContaining([
    "/api/v1/diseases", "/api/v1/epidemiology/metadata", "/api/v1/epidemiology/region",
  ]));
  expect(analyticsRequests.every(request => !request.authorization && !request.cookie)).toBe(true);
});

test("mapa veterinário consulta dados agregados anonimamente", async ({ page }) => {
  const analyticsRequests: { path: string; authorization: string | undefined }[] = [];
  await page.route("**/api/v1/**", route => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/v1/auth/refresh") return route.fulfill({ status: 401, json: {} });
    analyticsRequests.push({ path, authorization: route.request().headers().authorization });
    if (path === "/api/v1/animal/epidemiology/metadata") return route.fulfill({ json: { sourceDataset: "ESPORO_HISTORICAL_GABRIEL", publicationFingerprint: "animal-public-fixture", availableYears: [2026], availableMonthsByYear: { "2026": [1] } } });
    if (path === "/api/v1/animal/epidemiology/municipalities") return route.fulfill({ json: { sourceDataset: "ESPORO_HISTORICAL_GABRIEL", coverage: { status: "AVAILABLE", mappedRecords: 1, unknownTerritoryRecords: 0 }, items: [{ municipalityIbgeCode: "3301009", municipalityName: "Campos dos Goytacazes", notificationsTotal: 1 }] } });
    return route.fulfill({ status: 404, json: {} });
  });

  await page.goto(`${api}/epidemiologia-animal`);
  await expect(page).toHaveURL(/\/epidemiologia-animal$/);
  await expect(page.getByRole("heading", { name: "Painel epidemiológico animal" })).toBeVisible();
  await expect.poll(() => analyticsRequests.some(request => request.path === "/api/v1/animal/epidemiology/municipalities")).toBe(true);
  expect(analyticsRequests.map(request => request.path)).toEqual(expect.arrayContaining([
    "/api/v1/animal/epidemiology/metadata", "/api/v1/animal/epidemiology/municipalities",
  ]));
  expect(analyticsRequests.every(request => !request.authorization)).toBe(true);
});
