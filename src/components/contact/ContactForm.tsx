"use client";

import { useId, useState, type FormEvent } from "react";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { PaperPlaneTilt } from "@/components/ui/icons";
import { StableLabel } from "@/components/ui/StableLabel";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ENDPOINT = "https://api.web3forms.com/submit";

/** Both forms' fields: borderless, with a focus ring (and a red one while invalid). */
const FIELD =
  "w-full border-0 text-fg outline-none transition-shadow duration-200 placeholder:opacity-100 disabled:opacity-60";

/**
 * The contact section's form: frosted fields with their labels above, two
 * across on wide screens. The pop-up's: iOS filled fields with the label
 * inside, stacked, and a full-width Send.
 */
const LOOK = {
  section: {
    form: "mt-7 gap-3.5",
    row: "grid-cols-[1fr_1fr] gap-3.5 max-lg:grid-cols-[1fr]",
    label: "font-site text-[13px] text-muted",
    field: `${FIELD} rounded-xl bg-(--glass-fill) text-[0.95rem] shadow-(--glass-inset-shadow) placeholder:text-muted-2 frost focus:shadow-[0_0_0_2px_rgb(var(--accent-rgb)/0.55)] aria-invalid:not-focus:shadow-[0_0_0_2px_rgb(var(--danger-rgb)/0.7)]`,
    input: "h-11 px-3.5 py-0",
    textarea: "h-32 px-3.5 py-3 leading-[1.5] resize-none",
    actions: "gap-3",
    status: "",
  },
  panel: {
    form: "mt-[22px] gap-2.5",
    row: "grid-cols-[1fr] gap-2.5",
    label: "sr-only",
    field: `${FIELD} rounded-[10px] bg-(--popup-inset) text-[1rem] shadow-[inset_0_0_0_1px_var(--line)] placeholder:text-[color:var(--contact-placeholder,var(--muted-2))] focus:shadow-[0_0_0_2px_rgb(var(--accent-rgb)/0.55)] aria-invalid:not-focus:shadow-[0_0_0_2px_rgb(var(--danger-rgb)/0.7)]`,
    input: "h-11 px-3.5 py-0",
    textarea: "h-[116px] px-3.5 py-3 leading-[1.45] resize-none",
    actions: "mt-1.5 flex-col items-stretch gap-2",
    status: "text-center empty:hidden",
  },
} as const;

interface Fields {
  name: string;
  email: string;
  message: string;
}

type Status = "idle" | "invalid" | "sending" | "sent" | "failed";

/**
 * The site is static, so the form posts to Web3Forms, which emails the message
 * to Visal (replies go to the visitor's address). If that fails, the visitor
 * gets a plain link to email him instead.
 */
export function ContactForm({ dict, variant = "section" }: { dict: Dictionary; variant?: "section" | "panel" }) {
  const panel = variant === "panel";
  const look = LOOK[variant];
  const t = dict.contact;
  const id = useId();
  const [fields, setFields] = useState<Fields>({ name: "", email: "", message: "" });
  const [botcheck, setBotcheck] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState<Status>("idle");

  const invalid = {
    name: !fields.name.trim(),
    email: !EMAIL_PATTERN.test(fields.email.trim()),
    message: !fields.message.trim(),
  };
  const valid = !invalid.name && !invalid.email && !invalid.message;

  const update = (key: keyof Fields) => (value: string) => {
    setFields((f) => ({ ...f, [key]: value }));
    if (status === "sent" || status === "failed") setStatus("idle");
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (status === "sending") return;
    setAttempted(true);
    if (!valid) {
      setStatus("invalid");
      return;
    }
    setStatus("sending");
    const name = fields.name.trim();
    try {
      const response = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          access_key: profile.contactFormKey,
          subject: t.subject.replace("{name}", name),
          from_name: "saovisal.me",
          name,
          email: fields.email.trim(),
          message: fields.message.trim(),
          botcheck,
        }),
      });
      const result = (await response.json().catch(() => null)) as { success?: boolean } | null;
      if (!response.ok || !result?.success) throw new Error("not sent");
      setStatus("sent");
      setAttempted(false);
      setFields({ name: "", email: "", message: "" });
    } catch {
      setStatus("failed");
    }
  };

  const hints: Record<keyof Fields, string> = {
    name: t.namePlaceholder,
    email: t.emailPlaceholder,
    message: t.messagePlaceholder,
  };

  const field = (key: keyof Fields, label: string, multiline = false) => {
    const props = {
      id: `${id}-${key}`,
      name: key,
      value: fields[key],
      required: true,
      disabled: status === "sending",
      "aria-invalid": attempted && invalid[key] ? true : undefined,
      // The pop-up shows the label inside the empty field instead of above it.
      placeholder: panel ? label : hints[key],
      onChange: (event: { target: { value: string } }) => update(key)(event.target.value),
    };
    return (
      <label className="grid gap-1.5" htmlFor={props.id}>
        <span className={look.label}>{label}</span>
        {multiline ? (
          <textarea className={`${look.field} ${look.textarea}`} rows={4} maxLength={5000} {...props} />
        ) : (
          <input
            className={`${look.field} ${look.input}`}
            type={key === "email" ? "email" : "text"}
            autoComplete={key === "email" ? "email" : "name"}
            maxLength={200}
            {...props}
          />
        )}
      </label>
    );
  };

  return (
    <form className={`grid ${look.form}`} onSubmit={onSubmit} noValidate>
      <div className={`grid ${look.row}`}>
        {field("name", t.nameLabel)}
        {field("email", t.emailLabel)}
      </div>
      {field("message", t.messageLabel, true)}
      {/* Spam trap: hidden from people, ticked by bots. */}
      <input
        className="pointer-events-none absolute size-px opacity-0"
        type="checkbox"
        name="botcheck"
        tabIndex={-1}
        aria-hidden="true"
        checked={botcheck}
        onChange={(event) => setBotcheck(event.target.checked)}
      />
      <div className={`flex flex-wrap items-center ${look.actions}`}>
        <button
          className="btn btn-primary disabled:cursor-progress disabled:opacity-75"
          type="submit"
          disabled={status === "sending"}
        >
          {panel && <PaperPlaneTilt className="btn-glyph" />}
          {status === "sending" ? (
            <StableLabel dict={dict} pick={(d) => d.contact.sending} extra={[(d) => d.contact.send]} />
          ) : (
            <StableLabel dict={dict} pick={(d) => d.contact.send} extra={[(d) => d.contact.sending]} />
          )}
        </button>
        <p
          className={`font-code text-[0.8rem] text-muted data-[status=failed]:text-danger data-[status=invalid]:text-danger data-[status=sent]:text-accent [&_a]:text-accent [&_a]:underline ${look.status}`}
          role="status"
          data-status={status}
        >
          {status === "invalid" && t.invalid}
          {status === "sent" && t.sent}
          {status === "failed" && (
            <>
              {t.failed} <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </>
          )}
        </p>
      </div>
    </form>
  );
}
