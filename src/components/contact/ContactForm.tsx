"use client";

import { useId, useState, type FormEvent } from "react";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import { PaperPlaneTilt } from "@/components/ui/icons";
import { StableLabel } from "@/components/ui/StableLabel";
import styles from "./ContactForm.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ENDPOINT = "https://api.web3forms.com/submit";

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
export function ContactForm({
  dict,
  variant = "section",
}: {
  dict: Dictionary;
  /** "section": labelled fields side by side; "panel": the pop-up's stacked fields with a full-width Send. */
  variant?: "section" | "panel";
}) {
  const panel = variant === "panel";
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
      placeholder: panel ? label.charAt(0).toUpperCase() + label.slice(1) : hints[key],
      onChange: (event: { target: { value: string } }) => update(key)(event.target.value),
    };
    return (
      <label className={styles.field} htmlFor={props.id}>
        <span className={panel ? "sr-only" : undefined}>{label}</span>
        {multiline ? (
          <textarea rows={4} maxLength={5000} {...props} />
        ) : (
          <input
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
    <form className={`${styles.form} ${panel ? styles.panel : ""}`} onSubmit={onSubmit} noValidate>
      <div className={styles.row}>
        {field("name", t.nameLabel)}
        {field("email", t.emailLabel)}
      </div>
      {field("message", t.messageLabel, true)}
      {/* Spam trap: hidden from people, ticked by bots. */}
      <input
        className={styles.trap}
        type="checkbox"
        name="botcheck"
        tabIndex={-1}
        aria-hidden="true"
        checked={botcheck}
        onChange={(event) => setBotcheck(event.target.checked)}
      />
      <div className={styles.actions}>
        <button className="btn btn-primary" type="submit" disabled={status === "sending"}>
          {panel && <PaperPlaneTilt className="btn-glyph" />}
          {status === "sending" ? (
            <StableLabel dict={dict} pick={(d) => d.contact.sending} extra={[(d) => d.contact.send]} />
          ) : (
            <StableLabel dict={dict} pick={(d) => d.contact.send} extra={[(d) => d.contact.sending]} />
          )}
        </button>
        <p className={styles.status} role="status" data-status={status}>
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
