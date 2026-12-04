import { test, expect } from "@playwright/test";

test("exibe papéis e grants atuais na gestão administrativa", async ({ page }) => {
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

  await page.goto(`${base}/admin/usuarios`);
  await expect(page.getByText(/Papéis: REPRESENTANTE_MUNICIPAL/)).toBeVisible();
  await expect(page.getByText(/Grants: map\.human\.view/)).toBeVisible();
  await expect(page.getByText(/CLINIC:11111111-1111-1111-1111-111111111111/)).toBeVisible();
  await page.getByRole("button", { name: "Papéis e grants" }).click();
  await expect(page.getByLabel("Motivo auditável")).toBeVisible();
  await expect(page.getByRole("button", { name: /Conceder papel a user@nss\.test/ })).toBeVisible();

  await page.getByLabel("E-mail", { exact: true }).fill("convite@nss.test");
  await page.getByLabel("Papel inicial").selectOption("USUARIO_COMUM");
  await page.getByLabel("Senha atual", { exact: true }).fill("admin-password");
  await page.getByRole("button", { name: "Enviar convite" }).click();
  await expect(page.locator(".form-success")).toContainText("entrega ainda pode estar pendente");
  expect(invitation?.body).toEqual({ email: "convite@nss.test", role: "USUARIO_COMUM" });
  expect(invitation?.headers["x-step-up-proof"]).toBe("proof-test");
  expect(invitation?.headers["idempotency-key"]).toMatch(/^[0-9a-f-]{36}$/i);
  await page.getByLabel("Senha atual para operações administrativas").fill("admin-password");
  await page.getByRole("button", { name: "Resetar senha" }).click();
  await expect(page.locator(".form-success")).toContainText("entrega ainda pode estar pendente");
  expect(resetHeaders["x-step-up-proof"]).toBe("proof-test");
});
