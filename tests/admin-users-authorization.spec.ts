import { test, expect } from "@playwright/test";

test("exibe funções e acessos atuais na gestão administrativa", async ({ page }) => {
  const base = process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174";
  await page.route("**/api/v1/auth/csrf", route => route.fulfill({ status: 204, headers: { "Set-Cookie": "XSRF-TOKEN=csrf-test; Path=/; SameSite=Strict" } }));
  await page.route("**/api/v1/auth/step-up", route => route.fulfill({ json: { proof: "proof-test", expiresInSeconds: 300 } }));
  await page.route("**/api/v1/auth/refresh", route => route.fulfill({ json: {
    accessToken: "test-token",
    tokenType: "Bearer",
    expiresIn: 900,
    user: { id: 1, email: "admin@nss.test", name: "Admin" },
    permissions: ["USER_MANAGEMENT"],
  } }));
  await page.route("**/api/v1/admin/users/invitations", route => route.fulfill({ json: [] }));
  await page.route("**/api/v1/admin/users*", route => route.fulfill({ json: {
    items: [{ id: 2, email: "user@nss.test", name: "Usuário", active: true,
      roles: ["REPRESENTANTE_MUNICIPAL"], permissions: ["map.human.view"],
      grants: [{ permission: "map.human.view", scopeType: "CLINIC", clinicId: "11111111-1111-1111-1111-111111111111" }] }],
    page: 0, size: 60, hasNext: false, totalItems: 1,
  } }));
  let invitation: { body: Record<string, unknown>; headers: Record<string, string> } | null = null;
  await page.route("**/api/v1/admin/users", async route => {
    if (route.request().method() !== "POST") return route.fallback();
    invitation = { body: route.request().postDataJSON() as Record<string, unknown>, headers: route.request().headers() };
    await route.fulfill({ status: 201, json: { id: 3, email: "convite@nss.test", name: null, active: false, roles: ["USUARIO_COMUM"], permissions: [] } });
  });
  let resetHeaders: Record<string, string> = {};
  await page.route("**/api/v1/admin/users/2/password-reset", async route => {
    resetHeaders = route.request().headers();
    await route.fulfill({ status: 204, body: "" });
  });
  let roleChange: { body: Record<string, unknown>; headers: Record<string, string> } | null = null;
  await page.route("**/api/v1/users/2/roles", async route => {
    roleChange = { body: route.request().postDataJSON() as Record<string, unknown>, headers: route.request().headers() };
    await route.fulfill({ json: { updated: true } });
  });

  await page.goto(`${base}/admin/usuarios`);
  const userRow = page.getByRole("listitem").filter({ hasText: "user@nss.test" });
  await expect(userRow.locator("dd").nth(0)).toHaveText("Representante municipal");
  await expect(userRow.locator("dd").nth(1)).toContainText("Consultar dados de saúde humana");
  await expect(userRow.locator("dd").nth(1)).toContainText("clínica 11111111-1111-1111-1111-111111111111");
  await expect(page.locator("main > section input[type=password]")).toHaveCount(0);
  await page.getByRole("button", { name: "Gerenciar funções e acessos" }).click();
  await expect(page.getByLabel("Motivo da alteração")).toBeVisible();
  await expect(page.getByRole("button", { name: /Conceder função a user@nss\.test/ })).toBeVisible();
  await page.getByLabel("Motivo da alteração").fill("Ajuste de acesso solicitado pela coordenação.");
  await page.getByRole("button", { name: /Conceder função a user@nss\.test/ }).click();
  await page.getByRole("dialog").getByLabel("Senha atual").fill("admin-password");
  await page.getByRole("dialog").getByRole("button", { name: "Confirmar ação" }).click();
  await expect(page.locator("[role=status].fixed")).toContainText("Acesso atualizado.");
  expect(roleChange?.body).toMatchObject({ role: "USUARIO_COMUM", reason: "Ajuste de acesso solicitado pela coordenação.", stepUpProof: "proof-test" });
  expect(roleChange?.headers["x-step-up-proof"]).toBe("proof-test");

  await page.getByLabel("E-mail", { exact: true }).fill("convite@nss.test");
  await page.getByLabel("Papel inicial").selectOption("USUARIO_COMUM");
  await page.getByRole("button", { name: "Enviar convite" }).click();
  const confirmationPassword = page.getByRole("dialog").getByLabel("Senha atual");
  await expect(confirmationPassword).toHaveAttribute("type", "password");
  await page.getByRole("dialog").getByRole("button", { name: "Mostrar senha" }).click();
  await expect(confirmationPassword).toHaveAttribute("type", "text");
  await page.getByRole("dialog").getByRole("button", { name: "Esconder senha" }).click();
  await expect(confirmationPassword).toHaveAttribute("type", "password");
  await confirmationPassword.fill("admin-password");
  await page.getByRole("dialog").getByRole("button", { name: "Confirmar ação" }).click();
  await expect(page.locator("[role=status].fixed")).toContainText("entrega ainda pode estar pendente");
  expect(invitation?.body).toEqual({ email: "convite@nss.test", role: "USUARIO_COMUM" });
  expect(invitation?.headers["x-step-up-proof"]).toBe("proof-test");
  expect(invitation?.headers["idempotency-key"]).toMatch(/^[0-9a-f-]{36}$/i);
  await page.getByRole("button", { name: "Redefinir senha" }).click();
  await page.getByRole("dialog").getByLabel("Senha atual").fill("admin-password");
  await page.getByRole("dialog").getByRole("button", { name: "Confirmar ação" }).click();
  await expect(page.locator("[role=status].fixed")).toContainText("entrega ainda pode estar pendente");
  expect(resetHeaders["x-step-up-proof"]).toBe("proof-test");
});
