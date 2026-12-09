import { test, expect } from "@playwright/test";
import { login } from "./helpers";

const externalBuild = Boolean(process.env.PLAYWRIGHT_BASE_URL);

test("institutional home, links and browser history", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Boletins e indicadores de saúde para consulta",
  );
  await expect(page.getByRole("heading", { name: "Escolha o que deseja consultar" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Notícias recentes" })).toBeVisible();
  if (externalBuild) {
    await expect(page.locator("main")).toContainText(/snapshot estático de dados reais|dados sintéticos/);
  } else {
    await expect(page.getByRole("link", { name: /Conheça o painel de demonstração do NSS/ })).toBeVisible();
  }
  await page.getByRole("link", { name: /Acessar painéis/ }).click();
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

test("public legal routes render local demonstration content", async ({ page }) => {
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { name: "Política de privacidade" })).toBeVisible();
  await expect(page.getByText("Documento ilustrativo do ambiente de demonstração local.")).toBeVisible();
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

test("access request maps the selected purpose to requested permissions after review", async ({ page }) => {
  test.skip(Boolean(process.env.PLAYWRIGHT_BASE_URL), "Este cenário usa o servidor API local, não o build prod-mock.");
  let submitted: Record<string, unknown> | null = null;
  let submissionKey = "";
  await page.route("**/api/v1/auth/csrf", route => route.fulfill({ status: 204, headers: { "Set-Cookie": "XSRF-TOKEN=csrf-test; Path=/; SameSite=Strict" } }));
  await page.route("**/api/public/access-requests", async route => {
    submitted = route.request().postDataJSON() as Record<string, unknown>;
    submissionKey = route.request().headers()["idempotency-key"] || "";
... (+111 lines) [see remaining: rtk proxy git show HEAD:tests/home-geography.spec.ts | tail -n +125]
