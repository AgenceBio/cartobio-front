import { describe, it, expect, vi, beforeEach } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { refreshApi } from "@/api/endpoints/auth.api";
import { deriveRoles, ROLES, useUserStore } from "./user.js";

vi.mock("@/api/endpoints/auth.api", () => ({ refreshApi: vi.fn(), logoutApi: vi.fn(), verifyToken: vi.fn() }));

describe("deriveRoles()", () => {
  it("derives GUEST role if not logged in", () => {
    expect(deriveRoles({})).toEqual([ROLES.GUEST]);
  });

  it("uses the roles computed by the API", () => {
    expect(deriveRoles({ id: 1, roles: [ROLES.OC_CERTIF, ROLES.OC_AUDIT] })).toEqual([ROLES.OC_CERTIF, ROLES.OC_AUDIT]);
  });

  it("derives UNKNOWN role without any CartoBio role", () => {
    expect(deriveRoles({ id: 1, roles: [] })).toEqual([ROLES.UNKNOWN]);
  });

  it("derives UNKNOWN role from a profile stored before the API computed roles", () => {
    expect(deriveRoles({ id: 1, mainGroup: { id: 3, nom: "Super OC" } })).toEqual([ROLES.UNKNOWN]);
  });
});

describe("refresh()", () => {
  beforeEach(() => setActivePinia(createPinia()));

  it("clears the stored user when the API rejects the refresh", async () => {
    refreshApi.mockRejectedValueOnce({ response: { status: 401 } });
    const store = useUserStore();
    store.login({ id: 1, roles: [ROLES.OC_CERTIF] }, "");

    expect(await store.refresh()).toBeNull();
    expect(store.isLogged).toBe(false);
  });

  it("keeps the user on network errors (offline mode)", async () => {
    refreshApi.mockRejectedValueOnce(new Error("Network Error"));
    const store = useUserStore();
    store.login({ id: 1, roles: [ROLES.OC_CERTIF] }, "");

    expect(await store.refresh()).toBeNull();
    expect(store.isLogged).toBe(true);
  });
});
