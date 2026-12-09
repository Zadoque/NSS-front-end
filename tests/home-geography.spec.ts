import { test, expect } from "@playwright/test";
import { login } from "./helpers";

const externalBuild = Boolean(process.env.PLAYWRIGHT_BASE_URL);

test("public home exposes maps without news panels or registration", async ({ page }) => {
  const hiddenContentRequests: string[] = [];
  page.on("request", request => {
    if (/\/api\/(public\/)?(posts|bulletins)/.test(new URL(request.url()).pathname)) hiddenContentRequests.push(request.url());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Mapas epidemiológicos para consulta pública",
  );
  await expect(page.getByRole("heading", { name: "Sobre as consultas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Notícias recentes|Boletins/ })).toHaveCount(0);
  await expect(page.getByText(/Indicadores epidemiológicos/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Solicitar acesso/ })).toHaveCount(0);
  expect(hiddenContentRequests).toEqual([]);
  await page.getByRole("link", { name: "Mapa de saúde humana" }).click();
  await expect(page).toHaveURL(/\/mapa$/);
  await expect(page).not.toHaveURL(/\/login$/);
  await page.goto("/solicitar-acesso");
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
});

test("public About page renders the institutional fallback in demo", async ({ page }) => {
  await page.goto("/sobre");
  await expect(page.getByRole("heading", { name: "Sobre o NSS" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Instituições e hierarquia" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Como processamos os dados" })).toBeVisible();
  await expect(page.getByText("Ver os 49 códigos do catálogo")).toBeVisible();
  await expect(page.getByText("UENF", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Equipe de demonstração" })).toBeVisible();
  await page.getByRole("link", { name: /Equipe$/ }).click();
  await expect(page).toHaveURL(/#equipe$/);
  await expect(page.getByRole("heading", { name: "Pessoas e funções" })).toBeInViewport();
});

test("public About page consumes the current team contract", async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_BASE_URL), "Este cenário usa o servidor API local, não o build prod-mock.");
  await page.route("**/api/public/team", (route) => route.fulfill({ json: {
    revision: 2,
    team: [
      { id: "visible-member", displayName: "Ana Silva", role: "Coordenação", description: "Equipe pública", photoAssetId: "00000000-0000-4000-8000-000000000003", socialLinks: [], visible: true },
      { id: "hidden-member", displayName: "Pessoa oculta", role: "Pesquisadora", description: null, photoAssetId: null, socialLinks: [], visible: false },
    ],
  } }));
  await page.route("**/api/public/media/00000000-0000-4000-8000-000000000003", route => route.fulfill({ status: 404, body: "" }));
  await page.goto(`${process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174"}/sobre`);
  await expect(page.getByRole("heading", { name: "Ana Silva" })).toBeVisible();
  await page.locator("img.team-photo").scrollIntoViewIfNeeded();
  await expect(page.locator(".team-photo-fallback svg")).toBeVisible();
  await expect(page.getByText("Pessoa oculta", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "História do núcleo" })).toBeVisible();
});

for (const [path, heading] of [["/noticias", "Notícias"], ["/boletins", "Boletins epidemiológicos"]] as const) {
  test(`public ${path} route exposes an explicit demo empty state`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await expect(page.getByText(/demonstração/i).first()).toBeVisible();
  });
}

test("privacy and terms pages explain account, browser storage and research duties", async ({ page }) => {
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { name: "Política de privacidade" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Informações que podem ser usadas" })).toBeVisible();
  await expect(page.getByText(/O e-mail identifica a conta/)).toBeVisible();
  await expect(page.getByText(/A plataforma protege as senhas com criptografia/)).toBeVisible();
  await expect(page.getByText(/Ao entrar, o navegador pode guardar informações de sessão/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Direitos dos titulares — ANPD" })).toHaveAttribute("href", "https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados-1/direito-dos-titulares");
  await page.goto("/termos");
  await expect(page.getByRole("heading", { name: "Termos de uso" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pesquisas acadêmicas" })).toBeVisible();
  await expect(page.getByText(/A pessoa pesquisadora é responsável/)).toBeVisible();
  await expect(page.getByText(/não elimina as obrigações legais da UENF/)).toBeVisible();
});

test("legal text remains available when no document has been published in the API", async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_BASE_URL), "Este cenário usa o servidor Vite com API indisponível.");
  await page.route("**/api/public/legal/privacidade", route => route.fulfill({ status: 404, json: { message: "documento não encontrado" } }));
  await page.goto(`${process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174"}/privacidade`);
  await expect(page.getByRole("heading", { name: "Política de privacidade" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Informações que podem ser usadas" })).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("public search validates the minimum term in demo", async ({ page }) => {
  await page.goto("/buscar");
  await page.getByLabel("Termo de busca").fill("a");
  await page.getByRole("button", { name: "Pesquisar" }).click();
  await expect(page.getByRole("alert")).toContainText("ao menos 2 caracteres");
});

test("public news detail route renders local demonstration content", async ({ page }) => {
  await page.goto("/noticias/painel-de-demonstracao");
  await expect(page.getByRole("heading", { name: "Conheça o painel de demonstração do NSS" })).toBeVisible();
  await expect(page.getByText("NOTÍCIA FICTÍCIA · DEMONSTRAÇÃO")).toBeVisible();
});

test("published news renders the validated RichDocument contract", async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_BASE_URL), "Este cenário usa o servidor API local, não o build prod-mock.");
  const assetId = "00000000-0000-4000-8000-000000000001";
  const post = {
    id: "00000000-0000-4000-8000-000000000002", slug: "exemplo", title: "Notícia estruturada",
    summary: "Resumo publicado", subtitle: "Subtítulo", coverAssetId: assetId, publishedAt: "2026-12-03T12:00:00Z",
    content: { schemaVersion: 1, type: "doc", content: [
      { type: "paragraph", content: [{ type: "text", text: "Destaque", marks: [{ type: "bold" }] }, { type: "text", text: " fonte", marks: [{ type: "link", attrs: { href: "https://example.org/fonte" } }] }] },
      { type: "image", attrs: { assetId, label: "Mapa", caption: "Legenda da imagem", alt: "Mapa demonstrativo", credit: "NSS" } },
      { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "Item" }] }] }] },
      { type: "table", content: [{ type: "tableRow", content: [{ type: "tableHeader", content: [{ type: "text", text: "Período" }] }, { type: "tableCell", content: [{ type: "text", text: "2026" }] }] }] },
    ] },
  };
  await page.route("**/api/public/posts/exemplo", route => route.fulfill({ json: post }));
  await page.goto(`${process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174"}/noticias/exemplo`);
  await expect(page.getByRole("heading", { name: "Notícia estruturada" })).toBeVisible();
  await expect(page.locator(".rich-document > p strong")).toHaveText("Destaque");
  await expect(page.getByRole("link", { name: /fonte/ })).toHaveAttribute("href", "https://example.org/fonte");
  await expect(page.locator(".rich-image figcaption strong")).toHaveText("Mapa");
  await expect(page.locator(".rich-image figcaption span")).toHaveText("Legenda da imagem");
  await expect(page.locator(".rich-image figcaption small")).toHaveText("NSS");
  await expect(page.getByRole("listitem")).toContainText("Item");
  await expect(page.getByRole("table")).toContainText("2026");

  await page.route("**/api/public/posts/invalida", route => route.fulfill({ json: { ...post, slug: "invalida", content: { ...post.content, content: [{ type: "paragraph", content: [{ type: "text", text: "link", marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }] }] }] } } }));
  await page.goto(`${process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174"}/noticias/invalida`);
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.locator('a[href^="javascript:"]')).toHaveCount(0);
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
    await page.goto("/login");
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
