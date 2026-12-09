import { expect, test } from "@playwright/test";
import { login } from "./helpers";

async function loginAsAdmin(page: Parameters<typeof login>[0]) {
  await page.goto("/login");
  await page.getByRole("button", { name: "Usar conta administrativa" }).click();
  await page.getByLabel("Senha", { exact: true }).fill("123456");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/mapa$/);
}

test("demonstração local apresenta conteúdo público sintético e permite busca", async ({ page }) => {
  const homeApiRequests: string[] = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname.startsWith("/api/public/")) homeApiRequests.push(request.url());
  });
  await page.goto("/");
  const headerLogo = page.locator(".site-brand img");
  await expect(headerLogo).toBeVisible();
  await expect.poll(() => headerLogo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/institutional/brands/nss-logo.svg");
  const validation = await page.evaluate(async () => {
    const api = await import("/src/shared/api/localMock.ts");
    const schema = await import("/src/features/home/api/publicPostSchemas.ts");
    const parsed = schema.publicPostPageSchema.safeParse(await api.localMockRequest("/public/posts?page=0&size=3"));
    return parsed.success ? "ok" : JSON.stringify(parsed.error.issues);
  });
  expect(validation).toBe("ok");
  await expect(page.getByRole("button", { name: "Restaurar demonstração" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Mapa de saúde humana" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Notícias recentes" })).toHaveCount(0);
  expect(homeApiRequests).toEqual([]);
  await page.goto("/noticias");
  await page.getByRole("link", { name: /Conheça o painel de demonstração/ }).click();
  await expect(page.getByText("NOTÍCIA FICTÍCIA · DEMONSTRAÇÃO")).toBeVisible();
  await page.goto("/boletins");
  await expect(page.getByText("Fonte: Dados sintéticos", { exact: true })).toBeVisible();
  await expect(page.getByText("Arquivo ilustrativo sem download")).toBeVisible();
  await page.goto("/buscar");
  await page.getByLabel("Termo de busca").fill("painel");
  await page.getByRole("button", { name: "Pesquisar" }).click();
  await expect(page.getByRole("link", { name: /Conheça o painel/ })).toBeVisible();
});

test("solicitação de acesso não está disponível na interface pública", async ({ page }) => {
  await page.goto("/solicitar-acesso");
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
});

test("indica anos sem publicação e não consulta esse recorte", async ({ page }) => {
  await login(page);
  await page.getByLabel("Doença").first().selectOption("FMAC");
  const unavailable = page.getByRole("option", { name: "2026 — SINAN Indisponível" }).first();
  await expect(unavailable).toBeDisabled();
  await expect(page.getByText("2026 — SINAN Indisponível para esta doença.").first()).toBeVisible();
  await page.getByLabel("Doença").first().selectOption("DENG");
  await expect(page.getByRole("option", { name: "2026", exact: true }).first()).toBeEnabled();
});

test("oferece painel epidemiológico animal separado com série histórica municipal", async ({ page }) => {
  await login(page);
  await page.getByRole("link", { name: "Painel epidemiológico animal" }).click();
  await expect(page).toHaveURL(/\/epidemiologia-animal$/);
  await expect(page.getByRole("heading", { name: "Painel epidemiológico animal" })).toBeVisible();
  await expect(page.getByLabel("Doença").first()).toHaveValue("ESPORO");
  await expect(page.getByLabel("Doença").first()).toBeDisabled();
  await expect(page.getByText("Série histórica de esporotricose por município.").first()).toBeVisible();
  await expect(page.locator('svg[aria-label="Mapa interativo: Campos dos Goytacazes"]')).toBeVisible();
  await expect(page.getByLabel("Região")).toHaveCount(0);
  await expect(page.getByLabel("Estado")).toHaveCount(0);
  await expect(page.getByLabel("Pesquisar município")).toHaveCount(0);
  await expect(page.getByLabel("Município")).toHaveCount(0);
  await page.getByLabel("Ano").first().selectOption("2026");
  const animalMonth = page.getByLabel("Mês").first();
  await expect(animalMonth).toBeEnabled();
  await expect(animalMonth.locator("option").filter({ hasText: "Maio" })).toHaveCount(0);
  await animalMonth.selectOption("3");
  await expect(page.getByLabel("Sexo")).toHaveCount(0);
  await expect(page.getByLabel("Faixa etária")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Registrar notificação veterinária" })).toBeVisible();
});

test("conta desativada não consegue iniciar sessão", async ({ page }) => {
  await loginAsAdmin(page);
  await page.getByRole("link", { name: "Usuários", exact: true }).click();
  const user = page.getByRole("listitem").filter({ hasText: "representante@nss.local" });
  await user.getByRole("button", { name: "Desativar conta" }).click();
  await page.evaluate(() => localStorage.removeItem("nss.local-demo.session.v1"));
  await page.reload();
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill("representante@nss.local");
  await page.getByLabel("Senha", { exact: true }).fill("123456");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Credenciais DEMO inválidas");
});

test("persiste alterações locais e restaura os dados iniciais da demonstração", async ({ page }) => {
  await loginAsAdmin(page);
  await page.getByRole("link", { name: "Usuários", exact: true }).click();
  const representative = page.getByRole("listitem").filter({ hasText: "representante@nss.local" });
  await representative.getByRole("button", { name: "Desativar conta" }).click();
  await page.reload();
  await expect(page.getByRole("listitem").filter({ hasText: "representante@nss.local" }).getByText("Desativada")).toBeVisible();
  await page.getByRole("button", { name: "Restaurar demonstração" }).click();
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill("representante@nss.local");
  await page.getByLabel("Senha", { exact: true }).fill("123456");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/mapa$/);
});

test("administra usuários, usa busca por Enter e completa primeiro acesso", async ({ page }) => {
  await loginAsAdmin(page);
  await page.getByRole("link", { name: "Usuários", exact: true }).click();
  const representative = page.getByRole("listitem").filter({ hasText: "representante@nss.local" });
  await expect(representative.locator("dd").nth(0)).toHaveText("Representante municipal");
  await expect(representative.locator("dd").nth(1)).toContainText("Consultar dados de saúde humana");
  await expect(page.getByText(/grants/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Gerenciar funções e acessos" }).first().click();
  await expect(page.getByLabel("Motivo da alteração")).toBeVisible();
  await page.getByLabel("Pesquisar por nome ou e-mail").fill("Marina Souza");
  await page.getByLabel("Pesquisar por nome ou e-mail").press("Enter");
  await expect(page.getByRole("listitem").filter({ hasText: "marina.souza@nss.local" }).getByRole("heading", { name: "Marina Souza" })).toBeVisible();
  await page.getByLabel("Pesquisar por nome ou e-mail").fill("");
  await page.getByLabel("Pesquisar por nome ou e-mail").press("Enter");
  await page.getByLabel("E-mail", { exact: true }).fill("novo.usuario@nss.local");
  await page.getByLabel("Papel inicial").selectOption("USUARIO_COMUM");
  await page.getByRole("button", { name: "Enviar convite" }).click();
  await page.getByRole("dialog").getByLabel("Senha atual").fill("123456");
  await page.getByRole("dialog").getByRole("button", { name: "Confirmar ação" }).click();
  await page.getByRole("link", { name: "Abrir link para continuar o teste" }).click();
  await expect(page.getByText("novo.usuario@nss.local")).toBeVisible();
  await page.getByLabel("Nome", { exact: true }).fill("Novo Usuário");
  await page.getByLabel("Senha", { exact: true }).fill("senha-local-teste-123");
  await page.getByLabel("Confirme a senha").fill("senha-local-teste-123");
  await page.getByRole("button", { name: "Criar acesso" }).click();
  await expect(page.getByText("Cadastro concluído. Agora você pode entrar.")).toBeVisible();
  await page.goto("/admin/usuarios");
  const createdUser = page.getByRole("listitem").filter({ hasText: "novo.usuario@nss.local" });
  await expect(createdUser.getByRole("heading", { name: "Novo Usuário" })).toBeVisible();
});

test("fluxo local de redefinição de senha e persistência das alterações", async ({ page }) => {
  await page.goto("/esqueci-senha");
  await page.getByLabel("E-mail").fill("demo@nss.local");
  await page.getByRole("button", { name: "Enviar link" }).click();
  await page.getByRole("link", { name: "Abrir link de redefinição da demonstração" }).click();
  await page.getByLabel("Nova senha").fill("nova-senha-local-123");
  await page.getByLabel("Confirme a senha").fill("nova-senha-local-123");
  await page.getByRole("button", { name: "Redefinir senha" }).click();
  await expect(page.getByText("Senha redefinida com sucesso.")).toBeVisible();
  await page.goto("/login");
  await expect(page.locator("body")).not.toContainText("123456");
  await page.getByLabel("E-mail", { exact: true }).fill("demo@nss.local");
  await page.getByLabel("Senha", { exact: true }).fill("nova-senha-local-123");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/mapa$/);
});

test("notificação veterinária aceita envio sintético", async ({ page }) => {
  await login(page);
  await page.goto("/notificacoes-animais");
  await page.getByLabel("Clínica").selectOption("11111111-1111-4111-8111-111111111111");
  await page.getByRole("button", { name: "Próxima etapa" }).click();
  await page.getByLabel("Espécie").selectOption("1");
  await page.getByLabel("Castração").selectOption("2");
  for (let step = 0; step < 4; step += 1) await page.getByRole("button", { name: "Próxima etapa" }).click();
  await page.getByLabel(/Declaro que os dados têm fonte legítima/).check();
  await page.getByRole("button", { name: "Enviar notificação" }).click();
  await expect(page.getByText(/Notificação registrada: DEMO-/)).toBeVisible();
});

test("controles responsivos não ampliam a página em larguras móveis e intermediárias", async ({ page }) => {
  await loginAsAdmin(page);
  await page.getByRole("link", { name: "Usuários", exact: true }).click();
  for (const width of [390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});
