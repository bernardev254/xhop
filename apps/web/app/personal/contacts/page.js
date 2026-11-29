"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { shortenAddress } from "@/lib/format";
import {
  Button,
  Card,
  CopyButton,
  Field,
  Skeleton,
  Toast,
} from "@/components/ui";
import { Plus, Send, Users } from "@/components/icons";
import PageHeader from "@/components/dashboard/PageHeader";
import EmptyState from "@/components/dashboard/EmptyState";

export default function PersonalContactsPage() {
  const [contacts, setContacts] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ name: "", stellarAddress: "", email: "" });

  async function load() {
    try {
      const data = await apiFetch("/api/personal/contacts");
      setContacts(data);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addContact(event) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch("/api/personal/contacts", {
        method: "POST",
        body: {
          name: form.name.trim(),
          stellarAddress: form.stellarAddress.trim(),
          email: form.email.trim() || undefined,
        },
      });
      setForm({ name: "", stellarAddress: "", email: "" });
      setToast({ tone: "success", message: "Contact saved." });
      await load();
    } catch (err) {
      setToast({ tone: "error", message: err.message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Contacts"
        description="Save frequent Stellar addresses for faster payments."
      />

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-semibold">Saved contacts</h3>
          </div>
          {error ? (
            <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          ) : contacts === null ? (
            <div className="mt-4 space-y-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-16" />
              ))}
            </div>
          ) : contacts.length ? (
            <div className="mt-4 space-y-2">
              {contacts.map((contact) => (
                <div
                  key={contact.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{contact.name}</p>
                    <p className="font-mono text-[11px] text-ink-muted">
                      {shortenAddress(contact.stellarAddress, 7)}
                    </p>
                    {contact.email ? (
                      <p className="text-[11px] text-ink-muted">
                        {contact.email}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-1">
                    <CopyButton value={contact.stellarAddress} label="" />
                    <a
                      href={`/personal/send?destination=${encodeURIComponent(contact.stellarAddress)}`}
                      className="rounded-lg p-2 text-ink-muted transition hover:bg-ink/5 hover:text-ink"
                      aria-label={`Send to ${contact.name}`}
                    >
                      <Send className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={Users}
                title="No contacts yet"
                description="Save a Stellar address to reuse it later."
              />
            </div>
          )}
        </Card>

        <Card className="h-fit">
          <div className="flex items-center gap-2">
            <Plus className="h-4 w-4 text-ink-muted" />
            <h3 className="text-sm font-semibold">Add contact</h3>
          </div>
          <form className="mt-4 space-y-3" onSubmit={addContact}>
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
                placeholder="Amina"
              />
            </Field>
            <Field label="Stellar address">
              <input
                required
                value={form.stellarAddress}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    stellarAddress: event.target.value,
                  }))
                }
                className="input-base font-mono text-xs"
                placeholder="G..."
              />
            </Field>
            <Field label="Email" hint="Optional.">
              <input
                type="email"
                value={form.email}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    email: event.target.value,
                  }))
                }
                className="input-base"
                placeholder="amina@example.com"
              />
            </Field>
            <Button
              type="submit"
              className="w-full"
              loading={submitting}
              disabled={submitting}
            >
              Save contact
            </Button>
          </form>
        </Card>
      </div>

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
