"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/format";
import {
  Badge,
  Button,
  Card,
  CopyButton,
  Field,
  Skeleton,
  Toast,
} from "@/components/ui";
import { Plus, Users } from "@/components/icons";
import { useAuth } from "@/components/auth/AuthProvider";
import PageHeader from "@/components/dashboard/PageHeader";
import EmptyState from "@/components/dashboard/EmptyState";

export default function MerchantTeamPage() {
  const { user } = useAuth();
  const [team, setTeam] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  async function load() {
    try {
      const data = await apiFetch("/api/merchant/team");
      setTeam(data);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addStaff(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const data = await apiFetch("/api/merchant/team", {
        method: "POST",
        body: {
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password || undefined,
        },
      });
      setResult(data);
      setForm({ name: "", email: "", password: "" });
      setToast({ tone: "success", message: "Staff member added." });
      await load();
    } catch (err) {
      setToast({ tone: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  const isOwner = user?.role === "MERCHANT_OWNER";

  return (
    <div>
      <PageHeader
        title="Team"
        description="Manage who can create payment links and view payments."
      />

      {error ? (
        <Card className="mb-4 border-red-200 bg-red-50">
          <p className="text-sm font-semibold text-red-700">{error}</p>
        </Card>
      ) : null}

      {result ? (
        <Card className="mb-4 border-emerald-200 bg-emerald-50">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                Staff account created for {result.user?.email}
              </p>
              <div className="mt-2 inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 font-mono text-xs text-ink ring-1 ring-emerald-200">
                {result.temporaryPassword}
                <CopyButton value={result.temporaryPassword} />
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setResult(null)}>
              Dismiss
            </Button>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-semibold">Members</h3>
          </div>
          {team === null ? (
            <div className="mt-4 space-y-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-16" />
              ))}
            </div>
          ) : (
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-3">
                <div>
                  <p className="text-sm font-medium">{team.owner?.name}</p>
                  <p className="text-[11px] text-ink-muted">
                    {team.owner?.email}
                  </p>
                </div>
                <Badge tone="dark">Owner</Badge>
              </div>
              {team.members
                .filter((member) => member.user?.id !== team.owner?.id)
                .map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium">{member.user?.name}</p>
                      <p className="text-[11px] text-ink-muted">
                        {member.user?.email}
                      </p>
                      <p className="text-[10px] text-ink-muted">
                        Added {formatDate(member.createdAt)}
                      </p>
                    </div>
                    <Badge tone="neutral">{member.role}</Badge>
                  </div>
                ))}
              {team.members.filter(
                (member) => member.user?.id !== team.owner?.id,
              ).length === 0 ? (
                <p className="rounded-xl bg-ink/[0.03] px-4 py-6 text-center text-xs text-ink-muted">
                  No staff members yet.
                </p>
              ) : null}
            </div>
          )}
        </Card>

        {isOwner ? (
          <Card className="h-fit">
            <div className="flex items-center gap-2">
              <Plus className="h-4 w-4 text-ink-muted" />
              <h3 className="text-sm font-semibold">Add staff</h3>
            </div>
            <p className="mt-1 text-xs text-ink-muted">
              Staff can create links and view payments, but cannot manage the
              team.
            </p>
            <form className="mt-4 space-y-3" onSubmit={addStaff}>
              <Field label="Name">
                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  className="input-base"
                  placeholder="Staff name"
                />
              </Field>
              <Field label="Email">
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      email: event.target.value,
                    }))
                  }
                  className="input-base"
                  placeholder="staff@business.com"
                />
              </Field>
              <Field label="Temporary password" hint="Optional. Generated if blank.">
                <input
                  type="text"
                  minLength={8}
                  value={form.password}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      password: event.target.value,
                    }))
                  }
                  className="input-base"
                  placeholder="Optional"
                />
              </Field>
              <Button
                type="submit"
                className="w-full"
                loading={submitting}
                disabled={submitting}
              >
                Add staff member
              </Button>
            </form>
          </Card>
        ) : (
          <EmptyState
            icon={Users}
            title="Owner access required"
            description="Only the merchant owner can add or remove staff."
          />
        )}
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
