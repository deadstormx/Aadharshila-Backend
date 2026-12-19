import { resolve4, resolveMx } from "node:dns/promises";

const TYPOS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.co": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "hotmial.com": "hotmail.com",
  "outlok.com": "outlook.com",
};

type Result = { ok: true } | { ok: false; message: string };

export async function checkEmailDomain(email: string): Promise<Result> {
  const [name, domainRaw] = email.toLowerCase().split("@");
  const domain = domainRaw ?? "";

  if (TYPOS[domain]) return { ok: false, message: `Did you mean ${name}@${TYPOS[domain]}?` };

  const bad: Result = { ok: false, message: "This email address can't receive mail. Please check it." };
  try {
    if ((await resolveMx(domain)).length > 0) return { ok: true };
    return bad;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code !== "ENODATA" && code !== "ENOTFOUND") return { ok: true }; // network hiccup: don't block real customers
    try {
      return (await resolve4(domain)).length > 0 ? { ok: true } : bad;
    } catch {
      return bad;
    }
  }
}