"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { submitContact } from "@/app/contact/actions";
import { contact } from "@/content/contact";
import type { ContactOption } from "@/content/types";
import { contactEvent, track, trackAttrs } from "@/lib/analytics";
import {
  CONTACT_FIELDS,
  type ContactField,
  type ContactState,
  type ContactValues,
  HONEYPOT,
  STARTED_AT,
} from "@/lib/contact-fields";

const EMPTY: ContactValues = {
  service: "",
  stage: "",
  timeline: "",
  engagement: "",
  name: "",
  email: "",
  link: "",
  timezone: "",
};

function valuesOf(fd: FormData): ContactValues {
  const v = { ...EMPTY };
  for (const f of CONTACT_FIELDS) v[f] = String(fd.get(f) ?? "");
  return v;
}

/**
 * A rejected call means the action never answered: almost always the Vercel firewall's 429
 * (the rate limit). Next throws a generic error without the status, so every rejection shows
 * the limit message, which also points to email.
 */
async function send(prev: ContactState, fd: FormData): Promise<ContactState> {
  let result: ContactState;
  try {
    result = await submitContact(prev, fd);
  } catch {
    result = { status: "limit", values: valuesOf(fd) };
  }
  const ev = contactEvent(result, fd);
  if (ev) track(ev.name, ev.props);
  return result;
}

const chip =
  "inline-flex cursor-pointer items-center border border-line-2 bg-bg px-3 py-2 font-mono text-[13px] text-muted transition-colors hover:text-fg has-[:checked]:border-accent has-[:checked]:bg-accent/10 has-[:checked]:text-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent";
const input =
  "w-full border border-line-2 bg-bg px-3 py-2.5 text-fg placeholder:text-faint focus-visible:border-accent focus-visible:outline-none";
const errorText = "mt-1.5 text-sm text-danger";

function Choices({
  n,
  name,
  legend,
  options,
  value,
  error,
}: {
  n: number;
  name: ContactField;
  legend: string;
  options: ContactOption[];
  value: string;
  error?: string;
}) {
  const errId = `${name}-error`;
  return (
    <fieldset
      className="min-w-0"
      aria-describedby={error ? errId : undefined}
      aria-invalid={error ? true : undefined}
    >
      <legend className="mb-2.5 flex items-center gap-2.5 font-medium text-fg">
        <span
          aria-hidden="true"
          className="inline-grid size-6 place-items-center border border-accent font-mono text-xs text-accent"
        >
          {n}
        </span>
        {legend}
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label key={o.value} className={chip}>
            <input
              type="radio"
              name={name}
              value={o.value}
              defaultChecked={value === o.value}
              className="sr-only"
            />
            {o.label}
          </label>
        ))}
      </div>
      {error ? (
        <p id={errId} className={errorText}>
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

function Field({
  name,
  label,
  hint,
  type,
  value,
  error,
  autoComplete,
}: {
  name: ContactField;
  label: string;
  hint?: string;
  type: string;
  value: string;
  error?: string;
  autoComplete: string;
}) {
  const errId = `${name}-error`;
  return (
    <div>
      <label htmlFor={`contact-${name}`} className="mb-1.5 block font-medium">
        {label}
        {hint ? <span className="ml-2 text-sm text-faint">{hint}</span> : null}
      </label>
      <input
        id={`contact-${name}`}
        name={name}
        type={type}
        defaultValue={value}
        autoComplete={autoComplete}
        aria-describedby={error ? errId : undefined}
        aria-invalid={error ? true : undefined}
        className={input}
      />
      {error ? (
        <p id={errId} className={errorText}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** The triage form: choices instead of a message box, posted to a Server Action. */
export function ContactForm({
  email,
  zones,
  homeZone,
}: {
  email: string;
  zones: string[];
  homeZone: string;
}) {
  const [state, action, pending] = useActionState(send, { status: "idle" });
  const [startedAt, setStartedAt] = useState("");
  const [browserZone, setBrowserZone] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const zoneSelect = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    setStartedAt(String(Date.now()));
    setBrowserZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }, []);

  // Pre-fill the browser's zone without re-mounting the form (that would wipe early answers),
  // and only while the select still shows the server default.
  useEffect(() => {
    const el = zoneSelect.current;
    if (browserZone && el && el.value === homeZone) el.value = browserZone;
  }, [browserZone, homeZone]);

  // Every answer re-mounts the form, so focus would fall to <body>: move it to what changed
  // (the success note, the alert, or the first missing answer) and bring that into view.
  useEffect(() => {
    if (state.status === "idle") return;
    const root = box.current;
    if (!root) return;
    let target: HTMLElement | null = null;
    if (state.status === "invalid") {
      const first = CONTACT_FIELDS.find((f) => state.errors[f]);
      if (first)
        target =
          root.querySelector<HTMLElement>(`[name="${first}"]:checked`) ??
          root.querySelector<HTMLElement>(`[name="${first}"]`);
    } else target = root.querySelector<HTMLElement>("[data-result]");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "center" });
  }, [state]);

  if (state.status === "sent")
    return (
      <div ref={box}>
        <output
          data-result
          tabIndex={-1}
          className="block border border-accent bg-panel p-6 focus:outline-none"
        >
          <p className="font-display text-2xl font-bold">
            {contact.success.title}
          </p>
          <p className="mt-2 text-muted">{contact.success.body}</p>
        </output>
      </div>
    );

  const kept = state.status === "idle" ? EMPTY : state.values;
  const errors = state.status === "invalid" ? state.errors : {};
  const alert =
    state.status === "tooFast" ||
    state.status === "error" ||
    state.status === "limit"
      ? contact.errors[state.status]
      : "";
  const zone = kept.timezone || homeZone;
  // The browser may report a zone Node doesn't list (for example "Asia/Calcutta").
  const extra = [zone, browserZone].filter(
    (z, i, all) => z && !zones.includes(z) && all.indexOf(z) === i,
  );
  const zoneList = [...extra, ...zones];

  return (
    <div ref={box} className="border border-line-2 bg-panel p-5 sm:p-7">
      <div className="mb-7 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-lg font-medium">{contact.formTitle}</h2>
        <p className="font-mono text-xs text-faint">{contact.formTag}</p>
      </div>
      <form
        // Re-mount on every answer so kept values become the fields' defaults again.
        key={`${state.status}-${JSON.stringify(kept)}`}
        action={action}
        noValidate
        className="grid gap-8"
      >
        {alert ? (
          <div
            role="alert"
            data-result
            tabIndex={-1}
            className="border border-danger/60 bg-panel p-4 text-fg focus:outline-none"
          >
            {alert}{" "}
            <a
              href={`mailto:${email}`}
              {...trackAttrs("email-click", { place: "contact-alert" })}
              className="font-mono text-accent underline-offset-2 hover:underline"
            >
              {email}
            </a>
          </div>
        ) : null}
        <Choices
          n={1}
          name="service"
          legend={contact.legends.service}
          options={contact.services.map((s) => ({ value: s, label: s }))}
          value={kept.service}
          error={errors.service}
        />
        <Choices
          n={2}
          name="stage"
          legend={contact.legends.stage}
          options={contact.stages}
          value={kept.stage}
          error={errors.stage}
        />
        <Choices
          n={3}
          name="timeline"
          legend={contact.legends.timeline}
          options={contact.timelines}
          value={kept.timeline}
          error={errors.timeline}
        />
        <Choices
          n={4}
          name="engagement"
          legend={contact.legends.engagement}
          options={contact.engagements}
          value={kept.engagement}
          error={errors.engagement}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            name="name"
            label={contact.labels.name}
            type="text"
            value={kept.name}
            error={errors.name}
            autoComplete="name"
          />
          <Field
            name="email"
            label={contact.labels.email}
            type="email"
            value={kept.email}
            error={errors.email}
            autoComplete="email"
          />
          <Field
            name="link"
            label={contact.labels.link}
            hint={contact.labels.linkHint}
            type="url"
            value={kept.link}
            error={errors.link}
            autoComplete="url"
          />
          <div>
            <label
              htmlFor="contact-timezone"
              className="mb-1.5 block font-medium"
            >
              {contact.labels.timezone}
            </label>
            <select
              ref={zoneSelect}
              id="contact-timezone"
              name="timezone"
              defaultValue={zone}
              aria-describedby={errors.timezone ? "timezone-error" : undefined}
              className={input}
            >
              {zoneList.map((z) => (
                <option key={z} value={z}>
                  {z.replaceAll("_", " ")}
                </option>
              ))}
            </select>
            {errors.timezone ? (
              <p id="timezone-error" className={errorText}>
                {errors.timezone}
              </p>
            ) : null}
          </div>
        </div>
        {/* The trap: hidden from people and assistive tech, and marked so password managers and
          autofill skip it (a filled trap reads as a bot). */}
        <div
          aria-hidden="true"
          className="absolute -left-[9999px] h-px w-px overflow-hidden"
        >
          <label>
            Leave this empty
            <input
              type="text"
              name={HONEYPOT}
              tabIndex={-1}
              autoComplete="off"
              data-1p-ignore=""
              data-lpignore="true"
              data-bwignore=""
              data-form-type="other"
            />
          </label>
        </div>
        <input type="hidden" name={STARTED_AT} value={startedAt} />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-faint">{contact.privacy}</p>
          <button
            type="submit"
            disabled={!startedAt || pending}
            className="inline-flex items-center gap-2.5 border border-accent bg-accent px-[22px] py-3.5 font-mono text-[15px] font-medium text-on-accent transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? contact.sending : contact.send}
          </button>
        </div>
      </form>
    </div>
  );
}
