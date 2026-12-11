import { beforeEach, describe, expect, it, vi } from "vitest";

const calls: string[] = [];
const sendMail = vi.fn();
let due: unknown[] = [];
let configured = true;

vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail }) } }));
vi.mock("@/server/config/email", () => ({
  emailCredentials: () => (configured ? { user: "store@gmail.com", appPassword: "abcdefghijklmnop", cronSecret: "s".repeat(40), mailingAddress: "PO Box 1, New York, NY" } : null),
}));
vi.mock("@/lib/supabase/service", () => ({
  createSupabaseServiceClient: () => ({
    rpc: async (fn: string, args: Record<string, unknown>) => {
      calls.push(`${fn}:${String(args.p_order_id ?? args.p_user_id ?? "")}`);
      if (fn === "espr_review_requests_due") return { data: due, error: null };
      if (fn === "espr_claim_review_request") return { data: args.p_order_id !== "taken", error: null };
      return { data: null, error: null };
    },
  }),
}));

const { runReviewRequests } = await import("./review-requests");

const row = (order: string, items: { name: string; slug: string }[]) => ({
  order_id: order, order_number: `N-${order}`, user_id: "00000000-0000-0000-0000-0000000000e1", email: "ama@example.com",
  full_name: "Ama Mensah", delivered_at: "2026-12-01T00:00:00Z", items,
});

beforeEach(() => { calls.length = 0; sendMail.mockReset(); configured = true; });

describe("runReviewRequests", () => {
  it("does nothing until email is configured", async () => {
    configured = false;
    expect(await runReviewRequests()).toEqual({ status: "not-configured" });
    expect(calls).toEqual([]);
  });

  it("claims each order before sending, skips fully reviewed orders and orders another run took", async () => {
    due = [row("a", [{ name: "Soundbar", slug: "soundbar" }]), row("b", []), row("taken", [{ name: "TV", slug: "tv" }])];
    sendMail.mockResolvedValue({});
    expect(await runReviewRequests()).toEqual({ status: "done", due: 3, sent: 1, skipped: 1, failed: 0 });
    expect(calls).toEqual(["espr_review_requests_due:", "espr_claim_review_request:a", "espr_claim_review_request:b", "espr_claim_review_request:taken"]);
    const mail = sendMail.mock.calls[0]![0];
    expect(mail.to).toBe("ama@example.com");
    expect(mail.subject).toBe("How is your Soundbar?");
    expect(mail.headers["List-Unsubscribe"]).toMatch(/^<https:\/\/.+\/api\/email\/unsubscribe\?t=00000000-0000-0000-0000-0000000000e1\..+>$/);
    expect(mail.text).toMatch(/\/unsubscribe\?t=/);
  });

  it("releases the order when sending fails, so it is retried", async () => {
    due = [row("a", [{ name: "Soundbar", slug: "soundbar" }])];
    sendMail.mockRejectedValue(new Error("smtp down"));
    expect(await runReviewRequests()).toMatchObject({ sent: 0, failed: 1 });
    expect(calls).toContain("espr_release_review_request:a");
  });
});
