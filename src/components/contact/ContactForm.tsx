"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import { profile } from "@/content/profile";
import type { Dictionary } from "@/i18n";
import styles from "./ContactForm.module.css";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Fields {
  name: string;
  email: string;
  message: string;
}

/** Builds the subject and body shared by the mailto and Gmail links. */
function compose(fields: Fields, subjectTemplate: string) {
  const subject = subjectTemplate.replace("{name}", fields.name.trim() || "…");
  const body = `${fields.message.trim()}\n\n— ${fields.name.trim()} (${fields.email.trim()})`;
  return { subject, body };
}

/**
 * The site is static, so the form hands the message to the visitor's own
 * mail app (or Gmail) instead of posting it to a server.
 */
export function ContactForm({ dict }: { dict: Dictionary }) {
  const t = dict.contact;
  const id = useId();
  const [fields, setFields] = useState<Fields>({ name: "", email: "", message: "" });
  const [attempted, setAttempted] = useState(false);
  const [status, setStatus] = useState("");

  const invalid = {
    name: !fields.name.trim(),
    email: !EMAIL_PATTERN.test(fields.email.trim()),
    message: !fields.message.trim(),
  };
  const valid = !invalid.name && !invalid.email && !invalid.message;

  const gmailHref = useMemo(() => {
    const { subject, body } = compose(fields, t.subject);
    const params = new URLSearchParams({
      view: "cm",
      fs: "1",
      to: profile.email,
      su: subject,
      body,
    });
    return `https://mail.google.com/mail/?${params.toString()}`;
  }, [fields, t.subject]);

  const update = (key: keyof Fields) => (value: string) =>
    setFields((f) => ({ ...f, [key]: value }));

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    if (!valid) {
      setStatus(t.invalid);
      return;
    }
    const { subject, body } = compose(fields, t.subject);
    setStatus(t.opening);
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const field = (key: keyof Fields, label: string, multiline = false) => {
    const props = {
      id: `${id}-${key}`,
      name: key,
      value: fields[key],
      required: true,
      "aria-invalid": attempted && invalid[key] ? true : undefined,
      onChange: (event: { target: { value: string } }) => update(key)(event.target.value),
    };
    return (
      <label className={styles.field} htmlFor={props.id}>
        <span>{label}</span>
        {multiline ? (
          <textarea rows={4} {...props} />
        ) : (
          <input
            type={key === "email" ? "email" : "text"}
            autoComplete={key === "email" ? "email" : "name"}
            {...props}
          />
        )}
      </label>
    );
  };

  return (
    <form className={styles.form} onSubmit={onSubmit} noValidate>
      <div className={styles.row}>
        {field("name", t.nameLabel)}
        {field("email", t.emailLabel)}
      </div>
      {field("message", t.messageLabel, true)}
      <div className={styles.actions}>
        <button className="btn btn-primary" type="submit">
          {t.send}
        </button>
        <a
          className="btn btn-ghost"
          href={valid ? gmailHref : undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!valid}
          onClick={(event) => {
            if (valid) return;
            event.preventDefault();
            setAttempted(true);
            setStatus(t.invalid);
          }}
        >
          {t.gmail}
        </a>
        <p className={styles.status} role="status">
          {status}
        </p>
      </div>
    </form>
  );
}
