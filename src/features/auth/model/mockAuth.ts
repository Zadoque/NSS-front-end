import type { Session } from "./realAuth";
import { localMockAccount, localMockPassword } from "../../../shared/api/localMock";
import { isLocalMock, isProdMock } from "../../../shared/api/runtime";
export type { Session } from "./realAuth";

const SESSION_KEY = "nss.local-demo.session.v1";
let session: Session | null = (() => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as Session | null; } catch { return null; } })();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export const mockAuth = {
  credentials: { email: "demo@nss.local", password: "123456" },
  getSession: () => session,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  async login(email: string, password: string) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    const normalizedEmail = email.trim().toLowerCase();
    const user = localMockAccount(normalizedEmail);
    if (!user || !user.active || (!isLocalMock && normalizedEmail !== "demo@nss.local") || password !== localMockPassword(normalizedEmail)) {
      throw new Error("Credenciais DEMO inválidas.");
    }
    session = { id: user.id, email: user.email, displayName: user.name ?? user.email, roles: user.roles, permissions: user.permissions };
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* session remains available in this tab */ }
    notify();
    return session;
  },
  async restore() {
    if ((isProdMock && session?.permissions.includes("USER_MANAGEMENT")) || (session && !localMockAccount(session.email)?.active)) {
      session = null;
      try { localStorage.removeItem(SESSION_KEY); } catch { /* storage may be disabled */ }
    }
    return session;
  },
  logout() {
    session = null;
    try { localStorage.removeItem(SESSION_KEY); } catch { /* storage may be disabled */ }
    notify();
  },
};
