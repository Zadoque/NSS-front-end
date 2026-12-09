import { expect, test } from "@playwright/test";

test("janela diária muda às 02h em São Paulo, independente do fuso do navegador", async ({ browser }) => {
  const context = await browser.newContext({ timezoneId: "Asia/Tokyo" });
  const page = await context.newPage();
  const base = process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174";
  await page.goto(`${base}/login`);
  const days = await page.evaluate(async () => {
    const modulePath = "/src/features/dashboard/cache/operationalDay.ts";
    const { operationalDay } = await import(/* @vite-ignore */ modulePath);
    return [
      operationalDay(new Date("2026-11-10T04:59:59Z")),
      operationalDay(new Date("2026-11-10T05:00:00Z")),
      operationalDay(new Date("2027-01-01T04:00:00Z")),
    ];
  });
  expect(days).toEqual(["2026-11-09", "2026-11-10", "2026-12-31"]);
  await context.close();
});

test("cache reutiliza resposta e invalida a conta ao encerrar sessão", async ({ page }) => {
  const base = process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174";
  await page.route("**/api/v1/auth/refresh", route => route.fulfill({ status: 401 }));
  await page.route("**/api/v1/auth/login", route => route.fulfill({ json: { accessToken: "test", user: { id: 77, email: "cache@nss.test" } } }));
  await page.route("**/api/v1/auth/logout", route => route.fulfill({ status: 204 }));
  await page.goto(`${base}/login`);
  const result = await page.evaluate(async () => {
    const authPath = "/src/features/auth/model/realAuth.ts";
    const cachePath = "/src/features/dashboard/cache/dailyCache.ts";
    const { realAuth } = await import(/* @vite-ignore */ authPath);
    const { dailyCache } = await import(/* @vite-ignore */ cachePath);
    let calls = 0;
    const load = async () => ({ count: ++calls });
    const valid = (value: unknown): value is { count: number } => !!value && typeof value === "object" && typeof (value as { count?: unknown }).count === "number";
    await realAuth.login("cache@nss.test", "test");
    const first = await dailyCache("/sample", load, valid);
    const second = await dailyCache("/sample", load, valid);
    await realAuth.logout();
    await realAuth.login("cache@nss.test", "test");
    const third = await dailyCache("/sample", load, valid);
    return [first.count, second.count, third.count, calls];
  });
  expect(result).toEqual([1, 1, 2, 2]);
});

test("fingerprint de publicação separa snapshots epidemiológicos no IndexedDB", async ({ page }) => {
  const base = process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174";
  let fingerprint = "v1";
  let calls = 0;
  await page.route("**/api/v1/auth/refresh", route => route.fulfill({ status: 401 }));
  await page.route("**/api/v1/auth/login", route => route.fulfill({ json: { accessToken: "test", user: { id: 707, email: "fingerprint@nss.test" } } }));
  await page.route("**/api/v1/epidemiology/metadata", route => route.fulfill({ json: { availableYears: [2026], availableMonthsByYear: { "2026": [1] }, availableMonthsByDiseaseAndYear: { DENG: { "2026": [1] } }, municipalityOnlyScopes: [], publicationFingerprint: fingerprint } }));
  await page.route("**/api/v1/epidemiology/municipalities*", route => route.fulfill({ json: { items: [{ code: "3301009", name: "Campos", notificationsTotal: ++calls }], totalNotifications: calls, coverage: { status: "AVAILABLE", mappedNotificationsTotal: calls, unmappedNotificationsTotal: 0 }, filters: { year: 2026, month: 1 } } }));
  await page.goto(`${base}/login`);
  const first = await page.evaluate(async () => {
    const auth = await import(/* @vite-ignore */ "/src/features/auth/model/realAuth.ts");
    const source = await import(/* @vite-ignore */ "/src/features/dashboard/api/sources/apiDataSource.ts");
    await auth.realAuth.login("fingerprint@nss.test", "test");
    const request = { geography: "MUNICIPALITY", disease: "DENG", year: 2026, month: 1 } as const;
    return [(await source.apiDataSource.getEpidemiology(request)).totalNotifications, (await source.apiDataSource.getEpidemiology(request)).totalNotifications];
  });
  expect(first).toEqual([1, 1]);
  expect(calls).toBe(1);
  fingerprint = "v2";
  await page.reload();
  const second = await page.evaluate(async () => {
    const auth = await import(/* @vite-ignore */ "/src/features/auth/model/realAuth.ts");
    const source = await import(/* @vite-ignore */ "/src/features/dashboard/api/sources/apiDataSource.ts");
    await auth.realAuth.login("fingerprint@nss.test", "test");
    return (await source.apiDataSource.getEpidemiology({ geography: "MUNICIPALITY", disease: "DENG", year: 2026, month: 1 })).totalNotifications;
  });
  expect(second).toBe(2);
  expect(calls).toBe(2);
});

test("logout em outra aba impede gravação iniciada antes da invalidação", async ({ browser }) => {
  const context = await browser.newContext();
  await context.addInitScript(() => { Object.defineProperty(window, "BroadcastChannel", { value: undefined }); });
  await context.route("**/api/v1/auth/refresh", route => route.fulfill({ json: { accessToken: "test", user: { id: 88, email: "tabs@nss.test" } } }));
  await context.route("**/api/v1/auth/login", route => route.fulfill({ json: { accessToken: "test", user: { id: 88, email: "tabs@nss.test" } } }));
  await context.route("**/api/v1/auth/logout", route => route.fulfill({ status: 204 }));
  const base = process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174";
  const first = await context.newPage();
  const second = await context.newPage();
  await first.goto(`${base}/login`);
  await second.goto(`${base}/login`);
  const login = async (page: typeof first) => page.evaluate(async () => {
    const path = "/src/features/auth/model/realAuth.ts";
    const { realAuth } = await import(/* @vite-ignore */ path);
    await realAuth.login("tabs@nss.test", "test");
  });
  await login(first);
  await login(second);
  const pending = second.evaluate(async () => {
    const path = "/src/features/dashboard/cache/dailyCache.ts";
    const { dailyCache } = await import(/* @vite-ignore */ path);
    const load = () => new Promise<{ count: number }>(resolve => {
      (window as unknown as { releaseCache: () => void }).releaseCache = () => resolve({ count: 1 });
    });
    try {
      await dailyCache("/race", load, (value: unknown) => !!value && typeof value === "object");
      return "returned";
    } catch (error) {
      return error instanceof DOMException ? error.name : "other";
    }
  });
  await second.waitForFunction(() => typeof (window as unknown as { releaseCache?: unknown }).releaseCache === "function");
  await first.evaluate(async () => {
    const authPath = "/src/features/auth/model/realAuth.ts";
    const cachePath = "/src/features/dashboard/cache/dailyCache.ts";
    const { realAuth } = await import(/* @vite-ignore */ authPath);
    const { dailyCache } = await import(/* @vite-ignore */ cachePath);
    await realAuth.logout();
    await realAuth.login("tabs@nss.test", "test");
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        await dailyCache("/barrier", async () => ({ ok: true }), (value: unknown) => !!value && typeof value === "object");
        break;
      } catch (error) {
        if (!(error instanceof DOMException) || error.name !== "AbortError" || attempt === 4) throw error;
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
  });
  await second.evaluate(() => (window as unknown as { releaseCache: () => void }).releaseCache());
  expect(await pending).toBe("AbortError");
  await context.close();
});

test("falha ao limpar IndexedDB mantém o cache desativado após recarregar", async ({ page }) => {
  const base = process.env.PLAYWRIGHT_API_BASE_URL || "http://127.0.0.1:39174";
  await page.route("**/api/v1/auth/refresh", route => route.fulfill({ status: 401 }));
  await page.route("**/api/v1/auth/login", route => route.fulfill({ json: { accessToken: "test", user: { id: 99, email: "failure@nss.test" } } }));
  await page.route("**/api/v1/auth/logout", route => route.fulfill({ status: 204 }));
  await page.goto(`${base}/login`);
  const first = await page.evaluate(async () => {
... (+351 lines) [see remaining: rtk proxy git show HEAD:tests/cache-window.spec.ts | tail -n +137]
