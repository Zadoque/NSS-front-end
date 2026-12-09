import { expect, test } from "@playwright/test";

const base = process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174";

for (const path of ["/solicitar-acesso", "/acompanhar-solicitacao", "/confirmar-acesso?token=one-time-token"]) {
  test(`oculta a solicitação pública em ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
  });
}

test("decide solicitação administrativa com step-up e chave idempotente", async ({ page }) => {
  await page.route("**/api/v1/auth/refresh", route => route.fulfill({ json: {
    accessToken: "admin-token", tokenType: "Bearer", expiresIn: 900,
    user: { id: 7, email: "admin@nss.test", name: "Admin", roles: ["ADMINISTRADOR"] },
    permissions: ["USER_MANAGEMENT"],
  } }));
  await page.route("**/api/v1/auth/csrf", route => route.fulfill({ status: 204, headers: { "Set-Cookie": "XSRF-TOKEN=csrf-test; Path=/; SameSite=Strict" } }));
  await page.route("**/api/v1/auth/step-up", route => route.fulfill({ json: { proof: "proof-test", expiresInSeconds: 300 } }));
  await page.route("**/api/v1/access-requests?page=0&size=20", route => route.fulfill({ json: {
    items: [{ id: "2d0af197-1f1a-4d86-97b4-56c3bcddc010", status: "PENDING_REVIEW", createdAt: "2026-12-03T10:00:00Z", applicantName: "Ana", email: "ana@nss.test", justification: "Atividade de vigilância e pesquisa institucional.", requestedPermissions: ["map.human.view"] }],
    page: 0, size: 20, totalElements: 1, totalPages: 1, hasNext: false,
  } }));
  let request: { body: Record<string, unknown>; headers: Record<string, string> } | null = null;
  await page.route("**/api/v1/access-requests/*/decision", async route => {
    request = { body: route.request().postDataJSON() as Record<string, unknown>, headers: route.request().headers() };
    await route.fulfill({ json: { id: "2d0af197-1f1a-4d86-97b4-56c3bcddc010", status: "APPROVED" } });
  });
  await page.goto(`${base}/admin/solicitacoes-acesso`);
  await expect(page.getByRole("heading", { name: "Solicitações de acesso" })).toBeVisible();
  await page.getByRole("button", { name: "Aprovar solicitação" }).click();
  const confirmDecision = page.getByRole("dialog").getByRole("button", { name: "Confirmar decisão" });
  await expect(confirmDecision).toHaveCSS("background-color", "rgb(11, 58, 110)");
  await expect(confirmDecision).toHaveCSS("color", "rgb(255, 255, 255)");
  await page.getByRole("dialog").getByLabel("Senha atual").fill("admin-password");
  await confirmDecision.click();
  await expect(page.locator("[role=status].fixed")).toContainText("a entrega do e-mail ainda pode estar pendente");
  expect(request?.headers["idempotency-key"]).toMatch(/^[0-9a-f-]{36}$/i);
  expect(request?.headers["x-step-up-proof"]).toBe("proof-test");
  expect(request?.body).toMatchObject({ decision: "APPROVE", approvedPermissions: ["map.human.view"] });
});
