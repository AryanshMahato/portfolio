// The phone line on the résumé PDF and Word files. The number lives only in the RESUME_PHONE
// environment variable (Vercel and .env.local), never in a tracked file. Unset or blank: no phone.
export function resumePhone(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const phone = env.RESUME_PHONE?.trim();
  return phone ? phone : undefined;
}
