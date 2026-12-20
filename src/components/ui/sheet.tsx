"use client";
import * as React from "react";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/** Drawer built on Radix Dialog: focus trap, Escape to close, scroll lock, accessible title. */
export const Sheet = Dialog.Root;
export const SheetTrigger = Dialog.Trigger;
export const SheetClose = Dialog.Close;

export function SheetContent({
  side = "left",
  title,
  description,
  className,
  children,
}: {
  /** "panel": bottom sheet on phones, right-hand drawer from 768px. */
  side?: "left" | "right" | "bottom" | "panel";
  title: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-navy/40 data-[state=open]:animate-in" />
      <Dialog.Content
        className={cn(
          "fixed z-50 flex flex-col bg-surface shadow-raised outline-none",
          side === "left" && "inset-y-0 left-0 w-[min(22rem,88vw)]",
          side === "right" && "inset-y-0 right-0 w-[min(26rem,92vw)]",
          side === "bottom" && "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-lg pb-safe",
          side === "panel" && "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-lg pb-safe md:inset-x-auto md:inset-y-0 md:right-0 md:max-h-none md:w-[26rem] md:rounded-none md:pb-0",
          className,
        )}
        {...(description ? {} : { "aria-describedby": undefined })}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <Dialog.Title className="text-base font-semibold text-navy">{title}</Dialog.Title>
          <Dialog.Close className="inline-flex size-11 items-center justify-center rounded-md text-navy hover:bg-canvas" aria-label="Close">
            <X className="size-5" />
          </Dialog.Close>
        </div>
        {description ? <Dialog.Description className="sr-only">{description}</Dialog.Description> : null}
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
