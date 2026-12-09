import { test, expect } from "@playwright/test";
import { login } from "./helpers";

test("RJ: 92 municípios, distritos e bairros permanecem navegáveis", async ({ page }) => {
  const rjMap = await page.request.get("/maps/rj-municipalities.geojson");
  const rj = (await rjMap.json()) as { features: { properties: { code_muni: string; name_muni: string } }[] };
  const municipalities = rj.features.map(({ properties }) => ({ code: String(properties.code_muni), name: String(properties.name_muni) }));
  expect(municipalities).toHaveLength(92);

  await page.route("**/api/v1/diseases", route => route.fulfill({ json: { items: ["DENG"] } }));
  await page.route("**/api/v1/epidemiology/metadata", route => route.fulfill({ json: { availableYears: [2026], availableMonthsByYear: { "2026": [1] }, availableMonthsByDiseaseAndYear: { DENG: { "2026": [1] } } } }));
  await page.route("**/api/v1/epidemiology/**", route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/metadata")) return route.fallback();
    const geography = url.pathname.split("/").pop();
    const municipality = url.searchParams.get("municipalityCode");
    if (geography === "region") {
      return route.fulfill({ json: { items: ["N", "NE", "CO", "SE", "S"].map((code, i) => ({ code, name: code, notificationsTotal: i + 1 })), totalNotifications: 15, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 15, unmappedNotificationsTotal: 0 } } });
    }
    if (geography === "state") {
      return route.fulfill({ json: { items: ["31", "32", "33", "35"].map((code, i) => ({ code, name: code, notificationsTotal: i + 1 })), totalNotifications: 10, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 10, unmappedNotificationsTotal: 0 } } });
    }
    if (geography === "municipalities") {
      return route.fulfill({ json: { items: municipalities.map((item, i) => ({ ...item, notificationsTotal: i + 1 })), totalNotifications: 4278, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 4278, unmappedNotificationsTotal: 0 } } });
    }
    if (geography === "districts") {
      return route.fulfill({ json: { items: [{ code: `IBGE_DIST_${municipality}05`, name: "Distrito principal", notificationsTotal: 4 }], totalNotifications: 4, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 4, unmappedNotificationsTotal: 0 } } });
    }
    return route.fulfill({ json: { items: [{ code: `IBGE_BAIRRO_${municipality}0001`, name: "Bairro principal", notificationsTotal: 4 }], totalNotifications: 4, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 4, unmappedNotificationsTotal: 0 } } });
  });

  await login(page, "http://127.0.0.1:39174");
  await expect(page.locator(".ranking:visible")).toContainText("5 REGIÕES");
  await expect(page.locator(".ranking:visible li")).toHaveCount(5);
  await page.getByLabel("Região", { exact: true }).selectOption("N");
  await expect(page.getByLabel("Estado", { exact: true }).locator("option")).toHaveCount(8);
  await page.getByLabel("Região", { exact: true }).selectOption("SE");
  await expect(page.getByLabel("Estado", { exact: true }).locator("option")).toHaveCount(5);
  await expect(page.locator(".ranking:visible")).toContainText("4 ESTADOS");
  await expect(page.locator(".ranking:visible li")).toHaveCount(4);
  await expect(page.getByRole("button", { name: /^Minas Gerais · 1 notificações/ })).toBeVisible();
  await page.getByLabel("Estado", { exact: true }).selectOption("33");
  await expect(page.locator(".ranking:visible")).toContainText("92 MUNICÍPIOS");
  await expect(page.locator(".ranking:visible li")).toHaveCount(92);

  const neighborhoodAssets = await Promise.all(
    municipalities.map((item) => page.request.get(`/maps/national/neighborhoods/${item.code}.geojson`)),
  );
  neighborhoodAssets.forEach((asset, index) => {
    expect(asset.ok(), `GeoJSON ausente para ${municipalities[index].code}`).toBeTruthy();
  });

  await page.getByLabel("Município", { exact: true }).selectOption({ label: municipalities[0].name });
  await expect(page.getByLabel("Distrito", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Distrito", { exact: true }).locator("option")).toHaveCount(2);
  await expect(page.getByRole("heading", { name: "Bairros da notificação", exact: true })).toBeVisible();
  await page.getByLabel("Distrito", { exact: true }).selectOption({ index: 1 });
  await expect(page.getByLabel("Bairro da notificação", { exact: true })).toBeVisible();
  expect(await page.getByLabel("Bairro da notificação", { exact: true }).locator("option").count()).toBeGreaterThan(1);
  await page.getByRole("button", { name: "Voltar para distritos" }).click();
  await page.getByRole("button", { name: "Voltar para municípios" }).click();
  await expect(page.getByLabel("Estado", { exact: true })).toHaveValue("33");
  await expect(page.getByLabel("Município", { exact: true }).locator("option")).toHaveCount(93);

  // Rio de Janeiro has one district in the cartographic catalog. It must
  // open the neighborhood ranking directly instead of showing an empty
  // intermediate district map.
  await page.getByLabel("Município", { exact: true }).selectOption("3304557");
  await expect(page.getByRole("heading", { name: "Bairros da notificação", exact: true })).toBeVisible();
  await expect(page.locator("section.ranking:visible")).toContainText("Notificações por bairro da notificação");
  await page.getByRole("button", { name: "Voltar para municípios" }).click();
  await expect(page.locator(".map-card").getByRole("heading", { name: "Rio de Janeiro", exact: true })).toBeVisible();
  await expect(page.getByLabel("Distrito", { exact: true })).toHaveCount(0);
});

test.setTimeout(180_000);
test("RJ: o seletor abre distritos e bairros para cada um dos 92 municípios", async ({ page }) => {
  const rjMap = await page.request.get("/maps/rj-municipalities.geojson");
  const rj = (await rjMap.json()) as { features: { properties: { code_muni: string; name_muni: string } }[] };
  const municipalities = rj.features.map(({ properties }) => ({ code: String(properties.code_muni), name: String(properties.name_muni) }));
  expect(municipalities).toHaveLength(92);

  await page.route("**/api/v1/diseases", route => route.fulfill({ json: { items: ["DENG"] } }));
  await page.route("**/api/v1/epidemiology/metadata", route => route.fulfill({ json: { availableYears: [2026], availableMonthsByYear: { "2026": [1] }, availableMonthsByDiseaseAndYear: { DENG: { "2026": [1] } } } }));
  await page.route("**/api/v1/epidemiology/**", route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/metadata")) return route.fallback();
    const geography = url.pathname.split("/").pop();
    const municipality = url.searchParams.get("municipalityCode") ?? "";
    if (geography === "region") return route.fulfill({ json: { items: ["N", "NE", "CO", "SE", "S"].map((code) => ({ code, name: code, notificationsTotal: 1 })), totalNotifications: 5, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 5, unmappedNotificationsTotal: 0 } } });
    if (geography === "state") return route.fulfill({ json: { items: ["31", "32", "33", "35"].map((code) => ({ code, name: code, notificationsTotal: 1 })), totalNotifications: 4, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 4, unmappedNotificationsTotal: 0 } } });
    if (geography === "municipalities") return route.fulfill({ json: { items: municipalities.map((item) => ({ ...item, notificationsTotal: 1 })), totalNotifications: 92, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 92, unmappedNotificationsTotal: 0 } } });
    if (geography === "districts") return route.fulfill({ json: { items: [{ code: `IBGE_DIST_${municipality}05`, name: "Distrito principal", notificationsTotal: 1 }, { code: `IBGE_DIST_${municipality}08`, name: "Segundo distrito", notificationsTotal: 1 }], totalNotifications: 2, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 2, unmappedNotificationsTotal: 0 } } });
    return route.fulfill({ json: { items: [{ code: `IBGE_BAIRRO_${municipality}0001`, name: "Bairro principal", notificationsTotal: 1 }, { code: `IBGE_BAIRRO_${municipality}0002`, name: "Segundo bairro", notificationsTotal: 1 }], totalNotifications: 2, coverage: { status: "AVAILABLE", mappedNotificationsTotal: 2, unmappedNotificationsTotal: 0 } } });
  });

  await login(page, "http://127.0.0.1:39174");
  for (const municipality of municipalities) {
    await page.getByLabel("Região", { exact: true }).selectOption("SE");
    await page.getByLabel("Estado", { exact: true }).selectOption("33");
    await page.getByLabel("Município", { exact: true }).selectOption(municipality.code);
    const district = page.getByLabel("Distrito", { exact: true });
    await expect(district, municipality.name).toBeVisible();
    await expect(district.locator("option"), municipality.name).toHaveCount(3);
    const neighborhoodAsset = await page.request.get("/maps/national/neighborhoods/" + municipality.code + ".geojson");
    const neighborhoodFeatures = ((await neighborhoodAsset.json()) as { features: { properties?: { parentDistrictId?: string } }[] }).features;
    const districtValue = ["05", "08"]
      .map((suffix) => `IBGE_DIST_${municipality.code}${suffix}`)
      .find((code) => neighborhoodFeatures.some((feature) => feature.properties?.parentDistrictId === code));
    await district.selectOption(districtValue ? { value: districtValue } : { index: 1 });
    const neighborhood = page.getByLabel("Bairro da notificação", { exact: true });
    if (districtValue) {
      await expect(neighborhood, municipality.name).toBeVisible();
      expect(await neighborhood.locator("option").count(), municipality.name).toBeGreaterThanOrEqual(1);
    } else {
      await expect(neighborhood, municipality.name).toHaveCount(0);
    }
  }
});
