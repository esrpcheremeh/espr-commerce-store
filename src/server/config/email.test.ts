import { describe, expect, it } from "vitest";
import { emailStatus } from "./email";

const ok = { GMAIL_APP_PASSWORD: "abcd efgh ijkl mnop", CRON_SECRET: "x".repeat(40), SUPABASE_SECRET_KEY: "sb_secret_abc" };

describe("emailStatus", () => {
  it("is ready only with the app password, cron secret, database key and a mailing address", () => {
    expect(emailStatus(ok, "PO Box 1, New York, NY").ready).toBe(true);
    expect(emailStatus(ok, null).ready).toBe(false);
    expect(emailStatus({ ...ok, GMAIL_APP_PASSWORD: undefined }, "a").appPassword).toBe("missing");
    expect(emailStatus({ ...ok, GMAIL_APP_PASSWORD: "my-password-123" }, "a").appPassword).toBe("invalid");
    expect(emailStatus({ ...ok, CRON_SECRET: "short" }, "a").cronSecret).toBe("invalid");
    expect(emailStatus({ ...ok, SUPABASE_SECRET_KEY: "sb_secret_replace_me" }, "a").databaseKey).toBe("missing");
  });
  it("sends from the store email unless GMAIL_USER is set, and never returns a secret", () => {
    const s = emailStatus(ok, "a");
    expect(s.sender).toMatch(/@/);
    expect(JSON.stringify(s)).not.toContain("abcd");
    expect(emailStatus({ ...ok, GMAIL_USER: "shop@gmail.com" }, "a").sender).toBe("shop@gmail.com");
  });
});
