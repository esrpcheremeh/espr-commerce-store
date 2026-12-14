"use client";
import { useState, useTransition } from "react";
import { Check, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WhatsAppIcon } from "@/components/shared/whatsapp-icon";
import { updateReminderContact } from "../actions";

/** "Send on WhatsApp" opens the store's WhatsApp with the message ready; then mark it sent or stopped. */
export function ReminderActions({ id, sendUrl, sample }: { id: string; sendUrl: string; sample: boolean }) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const run = (change: "sent" | "stopped") => start(async () => {
    const r = await updateReminderContact(id, change);
    setNote(r.message);
  });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild size="sm" className="bg-whatsapp-dark hover:bg-whatsapp-dark/90">
        <a href={sendUrl} target="_blank" rel="noopener noreferrer"><WhatsAppIcon className="size-4" />Send on WhatsApp</a>
      </Button>
      <Button size="sm" variant="outline" disabled={pending || sample} onClick={() => run("sent")}>
        {pending ? <LoaderCircle aria-hidden className="animate-spin" /> : <Check aria-hidden />}Mark sent
      </Button>
      <Button size="sm" variant="ghost" disabled={pending || sample} onClick={() => run("stopped")}>They said stop</Button>
      <span role="status" className="text-xs text-muted">{note}</span>
    </div>
  );
}
