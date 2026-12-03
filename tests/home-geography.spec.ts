import { test, expect } from "@playwright/test";
import { login } from "./helpers";

const externalBuild = Boolean(process.env.PLAYWRIGHT_BASE_URL);

test("institutional home, links and browser history", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "acompanhar a saúde no território",
  );
  await expect(page.getByText("Onde estamos", { exact: true })).toBeVisible();
  if (externalBuild) {
    await expect(page.locator("main")).toContainText(/snapshot estático de dados reais|dados sintéticos/);
  } else {
    await expect(page.locator("main")).toContainText("dados sintéticos");
  }
  await page.getByRole("link", { name: "Acessar o mapa" }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  await login(page);
  await page.getByRole("link", { name: "Página inicial" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "Escolha o território" }),
  ).toBeVisible();
});

test("public About page renders the institutional fallback in demo", async ({ page }) => {
  await page.goto("/sobre");
  await expect(page.getByRole("heading", { name: "Sobre o NSS" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Instituições e hierarquia" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Como processamos os dados" })).toBeVisible();
  await expect(page.getByText("Ver os 49 códigos do catálogo")).toBeVisible();
  await expect(page.getByText("UENF", { exact: true })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("não está conectada no modo demonstração");
  await page.getByRole("link", { name: /Equipe$/ }).click();
  await expect(page).toHaveURL(/#equipe$/);
  await expect(page.getByRole("heading", { name: "Pessoas e funções" })).toBeInViewport();
});

test("public About page consumes the current team contract", async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_BASE_URL), "Este cenário usa o servidor API local, não o build prod-mock.");
  await page.route("**/api/public/team", (route) => route.fulfill({ json: {
    revision: 2,
    team: [
      { id: "visible-member", displayName: "Ana Silva", role: "Coordenação", description: "Equipe pública", photoAssetId: null, socialLinks: [], visible: true },
      { id: "hidden-member", displayName: "Pessoa oculta", role: "Pesquisadora", description: null, photoAssetId: null, socialLinks: [], visible: false },
    ],
  } }));
  await page.goto(`${process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174"}/sobre`);
  await expect(page.getByRole("heading", { name: "Ana Silva" })).toBeVisible();
  await expect(page.getByText("Pessoa oculta", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "História do núcleo" })).toBeVisible();
});

for (const [path, heading] of [["/noticias", "Notícias"], ["/boletins", "Boletins epidemiológicos"]] as const) {
  test(`public ${path} route exposes an explicit demo empty state`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.getByRole("status")).toContainText("modo demonstração");
  });
}

test("public legal routes do not claim a document in demo", async ({ page }) => {
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { name: "Política de privacidade" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("modo demonstração");
});

test("public search validates the minimum term in demo", async ({ page }) => {
  await page.goto("/buscar");
  await page.getByLabel("Termo de busca").fill("a");
  await page.getByRole("button", { name: "Pesquisar" }).click();
  await expect(page.getByRole("alert")).toContainText("ao menos 2 caracteres");
});

test("public news detail route has an explicit demo state", async ({ page }) => {
  await page.goto("/noticias/exemplo");
  await expect(page.getByRole("status")).toContainText("modo demonstração");
});

for (const width of [375, 1440]) {
  test(`selectors, search and breadcrumb synchronize at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.getByRole("link", { name: "Acessar o mapa" }).first().click();
    await login(page);
    await expect(page.getByLabel("Estado", { exact: true })).toBeDisabled();
    await page.getByLabel("Região", { exact: true }).selectOption("SE");
    await expect(page.locator(".geo")).toHaveCount(4);
    await page.getByLabel("Estado", { exact: true }).selectOption("RJ");
    await expect(page.locator(".geo")).toHaveCount(92);
    const search = page.getByLabel("Pesquisar município");
    const municipality = page.getByLabel("Município", { exact: true });
    await search.fill("cam");
    await municipality.selectOption("3301009");
    await expect(page.getByRole("heading", { name: "Distritos de Campos dos Goytacazes" })).toBeVisible();
    await expect(page.locator(".map-context")).toContainText(externalBuild ? /\d+ notificações/ : "120 notificações");
    if (width < 1024) await page.getByRole("tablist", { name: "Visualização do painel" }).getByRole("tab", { name: "Ranking" }).click();
    await expect(page.getByRole("heading", { name: "Notificações por distrito" })).toBeVisible();
    if (width < 1024) await page.getByRole("tablist", { name: "Visualização do painel" }).getByRole("tab", { name: "Mapa" }).click();
    await search.fill("maca");
    await expect(municipality.locator("option", { hasText: "Macaé" })).toHaveCount(1);
    await search.fill("macae");
    await expect(municipality).toHaveValue("3301009");
    await municipality.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(municipality).toHaveValue("3302403");
    await expect(page.locator(".map-context")).toContainText("Macaé");
    await search.fill("zzzz");
    await expect(page.locator("#municipality-help")).toContainText(
      "0 municípios encontrados",
    );
    await search.fill("");
    await municipality.selectOption({ label: "Angra dos Reis" });
    await expect(page.locator(".map-context")).toContainText("Sem registros");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.getByRole("button", { name: "Sudeste", exact: true }).click();
    await expect(page.getByLabel("Estado", { exact: true })).toHaveValue("");
    await expect(municipality).toHaveValue("");
    await expect(municipality).toBeDisabled();
    await page.getByRole("button", { name: "Brasil", exact: true }).click();
    await expect(page.getByLabel("Região", { exact: true })).toHaveValue("");
  });
}

test("map and ranking update selectors, including unavailable areas", async ({
  page,
}) => {
  await login(page);
  await page.getByRole("button", { name: /^Norte ·/ }).click();
  await expect(page.getByLabel("Região", { exact: true })).toHaveValue("N");
  await page.getByRole("button", { name: /^Sudeste ·/ }).click();
  await expect(page.getByLabel("Região", { exact: true })).toHaveValue("SE");
  await page.getByRole("button", { name: /^São Paulo ·/ }).click();
  await expect(page.getByLabel("Estado", { exact: true })).toHaveValue("SP");
  await page.getByRole("button", { name: /^Rio de Janeiro ·/ }).click();
  await expect(page.getByLabel("Estado", { exact: true })).toHaveValue("RJ");
  await page.getByRole("button", { name: /^Campos dos Goytacazes ·/ }).click();
  await expect(page.getByLabel("Município", { exact: true })).toHaveValue(
    "3301009",
  );
  await page.getByLabel("Município", { exact: true }).selectOption("3302403");
  await expect(page.getByLabel("Município", { exact: true })).toHaveValue(
    "3302403",
  );
});
