import "server-only";
import nodemailer from "nodemailer";
import { SITE } from "@/config/site";
import { receiptEmailCredentials } from "@/server/config/email";
import { buildTeamEmail, type TeamEmailInput } from "../team-email";

/** Sends a team email from the store's Gmail. False when sending is not set up or fails. */
export async function sendTeamEmail(to: string, input: Omit<TeamEmailInput, "storeName">): Promise<boolean> {
  const creds = receiptEmailCredentials();
  if (!creds) return false;
  const email = buildTeamEmail({ ...input, storeName: SITE.name });
  try {
    const transport = nodemailer.createTransport({ service: "gmail", auth: { user: creds.user, pass: creds.appPassword } });
    await transport.sendMail({ from: { name: SITE.name, address: creds.user }, replyTo: SITE.email, to, subject: email.subject, text: email.text, html: email.html });
    return true;
  } catch {
    return false;
  }
}
