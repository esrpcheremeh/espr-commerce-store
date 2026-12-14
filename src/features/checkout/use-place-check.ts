"use client";
import { useEffect, useState } from "react";
import { isUsStateCode } from "@/config/us-states";
import { normaliseZip, type UsAddress } from "@/features/delivery/us-address";
import type { PlaceCheck } from "@/features/delivery/us-places";

/** Whether the ZIP code belongs to the city and state typed (GET /api/address/check, cached). Null until all three are filled in. */
export function usePlaceCheck(address: Pick<UsAddress, "city" | "state" | "zip">): PlaceCheck | null {
  const zip = normaliseZip(address.zip)?.slice(0, 5) ?? null;
  const city = address.city.trim();
  const key = zip && city.length >= 2 && isUsStateCode(address.state) ? `${zip}|${city}|${address.state}` : null;
  const [result, setResult] = useState<{ key: string; check: PlaceCheck } | null>(null);
  useEffect(() => {
    if (!key) return;
    const [z, c, s] = key.split("|") as [string, string, string];
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/address/check?${new URLSearchParams({ zip: z, city: c, state: s })}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? (r.json() as Promise<PlaceCheck>) : null))
        .then((check) => { if (check) setResult({ key, check }); })
        .catch(() => { /* offline: no claim either way */ });
    }, 250);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [key]);
  return key && result?.key === key ? result.check : null;
}
