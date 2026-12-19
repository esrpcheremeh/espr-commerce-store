"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { FieldHint, Input, Label, Textarea } from "@/components/ui/input";
import { IconLoading, IconMail } from "@/components/ui/icons";
import { OFFER_MESSAGE_MAX, OFFER_SUBJECT_MAX, offerProblem } from "../offer-email";
import { sendOfferEmail, sendReminderEmail } from "../actions";

type Result = { ok: boolean; message: string } | null;
const Status = ({ r }: { r: Result }) => <p role="status" aria-live="polite" className={r ? (r.ok ? "text-sm font-medium text-success" : "text-sm font-medium text-danger") : "sr-only"}>{r?.message ?? ""}</p>;

/** One reminder email to a customer who didn't finish checking out. */
export function ReminderEmailButton({ id, disabled }: { id: string; disabled?: boolean }) {
  const [pending, start] = useTransition();
  const [r, setR] = useState<Result>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="outline" disabled={disabled || pending || r?.ok} onClick={() => start(async () => setR(await sendReminderEmail(id)))}>
        {pending ? <IconLoading aria-hidden className="animate-spin" /> : <IconMail aria-hidden />}Send reminder email
      </Button>
      <Status r={r} />
    </div>
  );
}

/** The owner writes an offer; it goes to every email subscriber after a confirmation. */
export function OfferComposer({ subscribers, disabled }: { subscribers: number; disabled: boolean }) {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [buttonPath, setButtonPath] = useState("/deals");
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const [r, setR] = useState<Result>(null);
  const problem = offerProblem(subject, message);
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (problem) return setR({ ok: false, message: problem }); setR(null); setConfirm(true); }}>
      <div>
        <Label htmlFor="offer-subject">Subject</Label>
        <Input id="offer-subject" value={subject} onChange={(e) => { setSubject(e.target.value); setConfirm(false); }} maxLength={OFFER_SUBJECT_MAX} placeholder="e.g. This weekend: 10% off all TVs" />
      </div>
      <div>
        <Label htmlFor="offer-message">Message</Label>
        <Textarea id="offer-message" rows={6} value={message} onChange={(e) => { setMessage(e.target.value); setConfirm(false); }} maxLength={OFFER_MESSAGE_MAX} />
        <FieldHint>Write it as you would to a customer. Only promise offers you will honour. A blank line starts a new paragraph.</FieldHint>
      </div>
      <div>
        <Label htmlFor="offer-link">Button opens</Label>
        <Input id="offer-link" value={buttonPath} onChange={(e) => { setButtonPath(e.target.value); setConfirm(false); }} maxLength={200} placeholder="/deals" />
        <FieldHint>A page on your store, e.g. /deals or /products/your-product.</FieldHint>
      </div>
      {confirm ? (
        <div className="space-y-2 rounded-md border border-line bg-canvas p-3 text-sm" role="group" aria-label="Confirm sending">
          <p className="font-semibold text-navy">Send “{subject.trim()}” to {subscribers} subscriber{subscribers === 1 ? "" : "s"}?</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" disabled={pending} onClick={() => start(async () => { const res = await sendOfferEmail({ subject, message, buttonPath }); setR(res); setConfirm(false); if (res.ok) { setSubject(""); setMessage(""); } })}>
              {pending ? <IconLoading aria-hidden className="animate-spin" /> : <IconMail aria-hidden />}Yes, send now
            </Button>
            <Button type="button" variant="outline" disabled={pending} onClick={() => setConfirm(false)}>Back</Button>
          </div>
        </div>
      ) : (
        <Button type="submit" disabled={disabled || subscribers === 0}><IconMail aria-hidden />Send offer</Button>
      )}
      <Status r={r} />
    </form>
  );
}
