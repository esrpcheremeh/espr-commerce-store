import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AdminPageHeader, TableFrame } from "@/components/shared/admin-page";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { listSettings } from "@/features/settings/server/settings";
import { CURRENCY, TIME_ZONE } from "@/config/locale";
import { MARKET } from "@/config/market";
import { getAdminContext } from "@/server/auth/viewer";
import { stripeStatus, type StripeMode } from "@/server/config/stripe";

const MODE_LABEL: Record<StripeMode, string> = { test: "Set (test mode)", live: "Set (live mode)", invalid: "Set, but not a Stripe key", missing: "Not added yet" };

export const metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const ctx = await getAdminContext();
  const settings = await listSettings(ctx);
  const stripe = stripeStatus();
  return (
    <>
      <AdminPageHeader title="Settings" sample={ctx.mode === "preview"} />
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Your session</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p>Signed in as <strong>{ctx.viewer?.email ?? "not signed in (preview)"}</strong></p>
            {ctx.viewer ? <p>Roles: {ctx.viewer.roles.length ? ctx.viewer.roles.map((r) => <Badge key={r} tone="navy" className="mr-1">{r}</Badge>) : "none"}</p> : null}
            {ctx.viewer ? <SignOutButton className="border border-line text-navy hover:bg-canvas" /> : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Store defaults</CardTitle></CardHeader>
          <CardContent>
            <dl className="divide-y divide-line text-sm">
              {[["Country", MARKET.country], ["Currency", `${CURRENCY} (${MARKET.currencyLongName}), stored in minor units`], ["Time zone", TIME_ZONE], ["Payment provider", MARKET.id === "gh" ? "Paystack (not yet connected)" : stripe.ready ? "Stripe (keys set)" : "Stripe (keys not added yet)"]].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 py-2"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
              ))}
            </dl>
          </CardContent>
        </Card>
        {MARKET.id === "us" ? (
          <Card>
            <CardHeader><CardTitle>Payments (Stripe)</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <dl className="divide-y divide-line">
                {([["Secret key (STRIPE_SECRET_KEY)", MODE_LABEL[stripe.secretKey]], ["Publishable key (NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY)", MODE_LABEL[stripe.publishableKey]], ["Webhook secret (STRIPE_WEBHOOK_SECRET)", stripe.webhookSecret === "set" ? "Set" : "Not added yet"]] as const).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 py-2"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
                ))}
              </dl>
              <p className="text-muted">For security, keys are never typed in or shown on this page. Add them in Vercel: project <strong>espr-commerce-store</strong>, Settings, Environment Variables (mark the secret key and webhook secret Sensitive; test keys on Preview first). This page updates after the next deployment. Card payments stay off until checkout is approved.</p>
            </CardContent>
          </Card>
        ) : null}
      </div>
      <section className="mt-6" aria-labelledby="store-settings">
        <h2 id="store-settings" className="mb-3 text-lg font-bold">Store settings</h2>
        {settings.length ? (
          <TableFrame label="Store settings">
            <thead><tr><th scope="col">Key</th><th scope="col">Value</th><th scope="col">Visibility</th><th scope="col">Description</th></tr></thead>
            <tbody>{settings.map((s) => <tr key={s.key}><td className="font-medium">{s.key}</td><td className="max-w-xs truncate font-mono text-xs">{s.value}</td><td>{s.isPublic ? <Badge tone="navy">Public</Badge> : <Badge>Private</Badge>}</td><td className="text-muted">{s.description ?? "—"}</td></tr>)}</tbody>
          </TableFrame>
        ) : <p className="text-sm text-muted">No store settings have been configured yet. Editing settings will be added with the operations workflows.</p>}
      </section>
    </>
  );
}
