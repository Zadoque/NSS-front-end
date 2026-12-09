import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { login } from "./helpers";

test("home pública não tem violações WCAG automatizadas", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/");
  const icon = page.locator('link[rel="icon"]');
  await expect(icon).toHaveAttribute("href", "/institutional/brands/nss-logo.svg");
  const iconResponse = await page.request.get("/institutional/brands/nss-logo.svg");
  expect(iconResponse.ok()).toBeTruthy();
  expect(iconResponse.headers()["content-type"]).toContain("image/svg+xml");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
});

test("login mantém foco de teclado e estados acessíveis", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused();
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("E-mail", { exact: true })).toBeFocused();
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("navegação pública pode ser operada por teclado", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).not.toBeFocused();
  for (let step = 0; step < 8 && !(await page.getByRole("button", { name: "Menu" }).evaluate(element => element === document.activeElement)); step += 1) {
    await page.keyboard.press("Tab");
  }
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
  await page.keyboard.press("Enter");
  const menu = page.getByRole("dialog", { name: "Menu principal" });
  await expect(menu).toBeVisible();
  await menu.getByRole("link", { name: "Entrar" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("menu móvel fecha por Escape e toque fora, com retorno de foco", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Menu" });
  const menu = page.getByRole("dialog", { name: "Menu principal" });
  await trigger.click();
  await expect(menu).toBeVisible();
  await expect.poll(() => page.locator("body").evaluate(element => getComputedStyle(element).overflow)).toBe("hidden");
  await page.keyboard.press("Escape");
  await expect(menu).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.mouse.click(8, 8);
  await expect(menu).not.toBeVisible();
  await expect(trigger).toBeFocused();
});

test("menu privado continua acessível em larguras entre navegação desktop e sidebar", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await login(page);
  const trigger = page.getByRole("button", { name: "Menu" });
  await expect(trigger).toBeVisible();
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "Menu principal" }).getByRole("link", { name: "Registrar notificação veterinária" })).toBeVisible();
});

test("home mantém conteúdo utilizável em zoom de 200%", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.evaluate(() => { document.documentElement.style.zoom = "2"; });
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBeTruthy();
});
