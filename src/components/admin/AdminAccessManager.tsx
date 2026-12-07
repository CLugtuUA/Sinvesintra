"use client";

import React, { useState } from "react";
import {
  grantAdminAccessAction,
  updateAdminPasswordAction,
} from "@/app/admin/access/actions";

export function AdminAccessManager({
  approvedEmails,
  grantsReady,
}: {
  approvedEmails: string[];
  grantsReady: boolean;
}) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [passwordPending, setPasswordPending] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [emailPending, setEmailPending] = useState(false);
  const [emailMessage, setEmailMessage] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emails, setEmails] = useState(approvedEmails);

  async function handlePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage(null);
    setPasswordError(null);
    setPasswordPending(true);

    try {
      const result = await updateAdminPasswordAction({ password, confirmation });
      if (!result.ok) {
        setPasswordError(result.error);
      } else {
        setPasswordMessage(result.message ?? "Password saved.");
        setPassword("");
        setConfirmation("");
      }
    } catch {
      setPasswordError("Unable to update the password. Please try again.");
    } finally {
      setPasswordPending(false);
    }
  }

  async function handleGrantSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setEmailMessage(null);
    setEmailError(null);
    setEmailPending(true);

    try {
      const result = await grantAdminAccessAction({ email });
      if (!result.ok) {
        setEmailError(result.error);
      } else {
        setEmails((current) =>
          current.includes(result.data.email)
            ? current
            : [...current, result.data.email].sort((a, b) => a.localeCompare(b))
        );
        setEmailMessage(result.message ?? "Admin access approved.");
        setEmail("");
      }
    } catch {
      setEmailError("Unable to grant access. Please try again.");
    } finally {
      setEmailPending(false);
    }
  }

  return (
    <div className="space-y-8">
      <section className="archival-frame p-6 sm:p-8" aria-labelledby="password-heading">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
          Account Security
        </p>
        <h2 id="password-heading" className="mt-2 font-display text-2xl font-medium text-ink">
          Set or change your password
        </h2>
        <p className="mt-2 max-w-2xl font-serif text-sm leading-relaxed text-ink-secondary">
          Set a password for this administrator account or replace its current password.
          Use at least 12 characters. Your current password is not required while signed in.
        </p>

        <form onSubmit={handlePasswordSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="admin-new-password"
              className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
            >
              New Password
            </label>
            <input
              id="admin-new-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="admin-confirm-password"
              className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
            >
              Confirm Password
            </label>
            <input
              id="admin-confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
            />
          </div>

          {passwordError && (
            <p role="alert" className="border border-accent bg-surface px-3 py-2 font-serif text-sm text-accent sm:col-span-2">
              {passwordError}
            </p>
          )}
          {passwordMessage && (
            <p role="status" className="border border-rule bg-surface px-3 py-2 font-serif text-sm text-ink sm:col-span-2">
              {passwordMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={passwordPending}
            className="w-fit border border-accent bg-accent px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60 sm:col-span-2"
          >
            {passwordPending ? "Saving…" : "Save Password"}
          </button>
        </form>
      </section>

      <section className="archival-frame p-6 sm:p-8" aria-labelledby="admin-access-heading">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-ornament">
          Administrator Access
        </p>
        <h2 id="admin-access-heading" className="mt-2 font-display text-2xl font-medium text-ink">
          Approve another email
        </h2>
        <p className="mt-2 max-w-2xl font-serif text-sm leading-relaxed text-ink-secondary">
          Existing accounts receive admin access immediately. An address without an account
          is approved now and receives the role when its owner first signs in. This does not
          send an email invitation.
        </p>

        {!grantsReady ? (
          <p role="alert" className="mt-5 border border-rule bg-surface px-3 py-2 font-serif text-sm text-ink-secondary">
            Apply the admin access migration before managing approved addresses.
          </p>
        ) : (
          <>
            <form onSubmit={handleGrantSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="admin-grant-email"
                  className="block font-mono text-[10px] uppercase tracking-wider text-ink-muted"
                >
                  Email Address
                </label>
                <input
                  id="admin-grant-email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="mt-1.5 w-full border border-rule bg-ground px-3 py-2.5 font-serif text-base text-ink focus:border-accent focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={emailPending}
                className="self-end border border-accent bg-accent px-5 py-2.5 font-mono text-[10px] uppercase tracking-[0.16em] text-accent-contrast transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {emailPending ? "Approving…" : "Grant Admin Access"}
              </button>
            </form>

            {emailError && (
              <p role="alert" className="mt-4 border border-accent bg-surface px-3 py-2 font-serif text-sm text-accent">
                {emailError}
              </p>
            )}
            {emailMessage && (
              <p role="status" className="mt-4 border border-rule bg-surface px-3 py-2 font-serif text-sm text-ink">
                {emailMessage}
              </p>
            )}

            <div className="mt-7 border-t border-rule-subtle pt-5">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                Approved Administrator Emails
              </h3>
              {emails.length > 0 ? (
                <ul className="mt-3 divide-y divide-rule-subtle border-y border-rule-subtle">
                  {emails.map((approvedEmail) => (
                    <li key={approvedEmail} className="py-2.5 font-serif text-sm text-ink">
                      {approvedEmail}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 font-serif text-sm text-ink-secondary">
                  No email grants are recorded yet.
                </p>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
