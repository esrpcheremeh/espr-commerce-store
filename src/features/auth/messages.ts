/** Friendly messages for sign-in problems (never reveals whether an email has an account). */
export function authErrorMessage(message: string | undefined): string {
  const m = message ?? "";
  if (/invalid login/i.test(m)) return "That email and password don't match. Please try again, or reset your password.";
  if (/not confirmed/i.test(m)) return "Please confirm your email first. Open the link we sent to your inbox.";
  if (/already registered|already been registered/i.test(m)) return "You already have an account with this email. Please sign in instead.";
  if (/rate limit|too many/i.test(m)) return "Too many tries. Please wait a few minutes and try again.";
  if (/same.*password|different from the old/i.test(m)) return "Please choose a new password that is different from your old one.";
  if (/weak|pwned|leaked/i.test(m)) return "Please choose a stronger password.";
  return "Something went wrong. Please check your connection and try again.";
}
