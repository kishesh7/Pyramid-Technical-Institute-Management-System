"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";

type Permission = {
  id: string;
  name: string;
  code: string;
  description: string | null;
};

type Role = {
  id: string;
  name: string;
  description: string | null;
  protected: boolean;
  assignedUserCount: number;
  permissions: Permission[];
};

type Account = {
  id: string;
  name: string;
  email: string;
  status: "ACTIVE" | "INACTIVE" | "ARCHIVED";
  isMainAdmin: boolean;
  roles: { role: { id: string; name: string } }[];
};

type ApiResult = {
  success?: boolean;
  message?: string;
  accounts?: Account[];
  roles?: Role[];
  permissions?: Permission[];
  account?: Account;
  role?: Role;
  temporaryPassword?: string;
};

type Tab = "accounts" | "roles";

async function requestApi(
  url: string,
  init?: RequestInit,
): Promise<ApiResult> {
  const response = await fetch(url, init);
  const result = (await response.json()) as ApiResult;

  if (!response.ok || !result.success) {
    throw new Error(result.message || "Unable to complete the request.");
  }

  return result;
}

export default function AccountsAdmin() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [tab, setTab] = useState<Tab>("accounts");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [oneTimePassword, setOneTimePassword] = useState<{
    email: string;
    value: string;
  } | null>(null);

  const [accountName, setAccountName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [accountRoleId, setAccountRoleId] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<Record<string, string>>({});

  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [selectedPermissionCodes, setSelectedPermissionCodes] = useState<
    string[]
  >([]);

  const assignableRoles = useMemo(
    () => roles.filter((role) => !role.protected),
    [roles],
  );
  const permissionGroups = useMemo(() => {
    const groups = new Map<string, Permission[]>();
    for (const permission of permissions) {
      const moduleName = permission.code.split(".")[0] || "other";
      const items = groups.get(moduleName) ?? [];
      items.push(permission);
      groups.set(moduleName, items);
    }
    return [...groups.entries()].sort(([left], [right]) =>
      left.localeCompare(right),
    );
  }, [permissions]);

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [accountResult, roleResult] = await Promise.all([
        requestApi("/api/admin/accounts"),
        requestApi("/api/admin/roles"),
      ]);
      const nextAccounts = accountResult.accounts ?? [];
      const nextRoles = roleResult.roles ?? [];

      setAccounts(nextAccounts);
      setRoles(nextRoles);
      setPermissions(roleResult.permissions ?? []);
      setSelectedRoles(
        Object.fromEntries(
          nextAccounts.map((account) => [
            account.id,
            account.roles[0]?.role.id ?? "",
          ]),
        ),
      );
      setAccountRoleId((current) => current || nextRoles.find((role) => !role.protected)?.id || "");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load accounts and roles.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function createAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    setOneTimePassword(null);

    try {
      const result = await requestApi("/api/admin/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: accountName,
          email: accountEmail,
          roleId: accountRoleId,
        }),
      });

      setAccountName("");
      setAccountEmail("");
      if (result.temporaryPassword) {
        setOneTimePassword({
          email: accountEmail.trim().toLowerCase(),
          value: result.temporaryPassword,
        });
      }
      setNotice("Dashboard account created.");
      await loadData();
    } catch (createError) {
      setError(
        createError instanceof Error
          ? createError.message
          : "Unable to create the account.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateAccount(
    account: Account,
    changes: { roleId?: string; status?: "ACTIVE" | "INACTIVE"; resetPassword?: true },
  ) {
    setSaving(true);
    setError("");
    setNotice("");
    setOneTimePassword(null);

    try {
      const result = await requestApi(
        `/api/admin/accounts/${encodeURIComponent(account.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(changes),
        },
      );

      if (result.temporaryPassword) {
        setOneTimePassword({
          email: account.email,
          value: result.temporaryPassword,
        });
      }
      setNotice(
        changes.resetPassword
          ? "A new temporary password was generated."
          : "Account updated.",
      );
      await loadData();
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Unable to update the account.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function saveRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const url = editingRoleId
        ? `/api/admin/roles/${encodeURIComponent(editingRoleId)}`
        : "/api/admin/roles";
      await requestApi(url, {
        method: editingRoleId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: roleName,
          description: roleDescription,
          permissionCodes: selectedPermissionCodes,
        }),
      });

      clearRoleForm();
      setNotice(editingRoleId ? "Role updated." : "Role created.");
      await loadData();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save the role.",
      );
    } finally {
      setSaving(false);
    }
  }

  function editRole(role: Role) {
    if (role.protected) return;
    setEditingRoleId(role.id);
    setRoleName(role.name);
    setRoleDescription(role.description ?? "");
    setSelectedPermissionCodes(role.permissions.map(({ code }) => code));
    setError("");
    setNotice("");
  }

  function clearRoleForm() {
    setEditingRoleId(null);
    setRoleName("");
    setRoleDescription("");
    setSelectedPermissionCodes([]);
  }

  function togglePermission(code: string) {
    setSelectedPermissionCodes((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code],
    );
  }

  async function copyTemporaryPassword() {
    if (!oneTimePassword) return;
    try {
      await navigator.clipboard.writeText(oneTimePassword.value);
      setNotice("Temporary password copied. Save it securely.");
    } catch {
      setError("Unable to copy the password. Select and copy it manually.");
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-800">
          Dashboard Accounts &amp; Roles
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Create login accounts and control module access through one role per
          account.
        </p>
      </header>

      {(error || notice) && (
        <div
          role={error ? "alert" : "status"}
          className={`rounded-xl border p-4 text-sm ${
            error
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {error || notice}
        </div>
      )}

      {oneTimePassword && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
          <p className="font-semibold">
            Temporary password for {oneTimePassword.email}
          </p>
          <p className="mt-1 break-all font-mono">{oneTimePassword.value}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void copyTemporaryPassword()}
              className="rounded-lg bg-amber-900 px-3 py-2 font-semibold text-white"
            >
              Copy password
            </button>
            <span>Shown only once. Share it securely.</span>
          </div>
        </section>
      )}

      <div className="flex gap-2 border-b border-slate-200">
        {(["accounts", "roles"] as const).map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={`border-b-2 px-4 py-3 text-sm font-semibold ${
              tab === value
                ? "border-sky-700 text-sky-800"
                : "border-transparent text-slate-500"
            }`}
          >
            {value === "accounts" ? "Accounts" : "Roles & permissions"}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="rounded-xl bg-white p-8 text-center text-sm text-slate-500">
          Loading account settings...
        </p>
      ) : tab === "accounts" ? (
        <div className="space-y-6">
          <form
            onSubmit={createAccount}
            className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-4"
          >
            <label className="text-sm font-medium text-slate-700">
              Name
              <input
                required
                maxLength={191}
                value={accountName}
                onChange={(event) => setAccountName(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Email
              <input
                required
                type="email"
                maxLength={254}
                value={accountEmail}
                onChange={(event) => setAccountEmail(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Role
              <select
                required
                value={accountRoleId}
                onChange={(event) => setAccountRoleId(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              >
                <option value="">Select a role</option>
                {assignableRoles.map((role) => (
                  <option key={role.id} value={role.id}>
                    {role.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={saving || !assignableRoles.length}
                className="w-full rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                Create account
              </button>
            </div>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map((account) => {
                  const currentRole = account.roles[0]?.role;
                  const selectedRoleId =
                    selectedRoles[account.id] ?? currentRole?.id ?? "";
                  const hasSingleRole = account.roles.length === 1;

                  return (
                    <tr key={account.id}>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-slate-800">
                          {account.name}
                          {account.isMainAdmin && (
                            <span className="ml-2 rounded-full bg-violet-100 px-2 py-1 text-xs text-violet-800">
                              Main Admin
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">{account.email}</p>
                      </td>
                      <td className="px-4 py-4">
                        {account.isMainAdmin ? (
                          <span>{currentRole?.name ?? "Unassigned"}</span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <select
                              value={selectedRoleId}
                              onChange={(event) =>
                                setSelectedRoles((current) => ({
                                  ...current,
                                  [account.id]: event.target.value,
                                }))
                              }
                              className="rounded-lg border border-slate-300 px-2 py-1.5"
                            >
                              {roles.map((role) => (
                                <option
                                  key={role.id}
                                  value={role.id}
                                  disabled={
                                    role.protected && role.id !== currentRole?.id
                                  }
                                >
                                  {role.name}
                                  {role.protected ? " (protected)" : ""}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={
                                saving ||
                                (hasSingleRole &&
                                  selectedRoleId === currentRole?.id) ||
                                !selectedRoleId
                              }
                              onClick={() =>
                                void updateAccount(account, {
                                  roleId: selectedRoleId,
                                })
                              }
                              className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold disabled:opacity-50"
                            >
                              Save
                            </button>
                          </div>
                        )}
                        {!hasSingleRole && (
                          <p className="mt-1 text-xs text-red-600">
                            Account has invalid role assignments; sign-in is
                            blocked until corrected.
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-4">{account.status}</td>
                      <td className="px-4 py-4 text-right">
                        {account.isMainAdmin ? (
                          <span className="text-xs text-slate-400">
                            Protected
                          </span>
                        ) : (
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() =>
                                void updateAccount(account, {
                                  status:
                                    account.status === "ACTIVE"
                                      ? "INACTIVE"
                                      : "ACTIVE",
                                })
                              }
                              className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold"
                            >
                              {account.status === "ACTIVE"
                                ? "Deactivate"
                                : "Activate"}
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Generate a new temporary password for ${account.email}?`,
                                  )
                                ) {
                                  void updateAccount(account, {
                                    resetPassword: true,
                                  });
                                }
                              }}
                              className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs font-semibold"
                            >
                              Reset password
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {accounts.length === 0 && (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-4 py-8 text-center text-slate-500"
                    >
                      No dashboard accounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
          <form
            onSubmit={saveRole}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                {editingRoleId ? "Edit custom role" : "Create custom role"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Select only the functions this role should access.
              </p>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Role name
              <input
                required
                maxLength={191}
                value={roleName}
                onChange={(event) => setRoleName(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Description
              <textarea
                maxLength={500}
                value={roleDescription}
                onChange={(event) => setRoleDescription(event.target.value)}
                rows={2}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <div className="max-h-[28rem] space-y-4 overflow-y-auto pr-2">
              {permissionGroups.map(([moduleName, modulePermissions]) => (
                <fieldset
                  key={moduleName}
                  className="rounded-xl border border-slate-200 p-3"
                >
                  <legend className="px-1 text-sm font-bold capitalize text-slate-800">
                    {moduleName}
                  </legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {modulePermissions.map((permission) => (
                      <label
                        key={permission.id}
                        className="flex items-start gap-2 text-sm text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={selectedPermissionCodes.includes(
                            permission.code,
                          )}
                          onChange={() => togglePermission(permission.code)}
                          className="mt-1"
                        />
                        <span>
                          <span className="block font-medium">
                            {permission.name}
                          </span>
                          <span className="text-xs text-slate-500">
                            {permission.code}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              {permissions.length === 0 && (
                <p className="text-sm text-slate-500">
                  No permission records are available to assign.
                </p>
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {editingRoleId ? "Save role" : "Create role"}
              </button>
              {editingRoleId && (
                <button
                  type="button"
                  onClick={clearRoleForm}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          <section className="space-y-3">
            {roles.map((role) => (
              <article
                key={role.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-800">
                      {role.name}
                      {role.protected && (
                        <span className="ml-2 rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800">
                          Protected system role
                        </span>
                      )}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {role.description || "No description"}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {role.assignedUserCount} assigned account(s) ·{" "}
                      {role.permissions.length} permission(s)
                    </p>
                  </div>
                  {!role.protected && (
                    <button
                      type="button"
                      onClick={() => editRole(role)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold"
                    >
                      Edit permissions
                    </button>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {role.permissions.map((permission) => (
                    <span
                      key={permission.code}
                      className="rounded-full bg-sky-50 px-2.5 py-1 text-xs text-sky-800"
                    >
                      {permission.code}
                    </span>
                  ))}
                  {role.permissions.length === 0 && (
                    <span className="text-xs text-slate-400">
                      No permissions assigned
                    </span>
                  )}
                </div>
              </article>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
