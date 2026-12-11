import nodemailer from 'nodemailer';
import { createHash, randomInt } from 'node:crypto';
import { prisma } from './prisma.js';
import { HttpError } from './auth.js';

export type OtpPurpose = 'signup' | 'reset' | 'password-change';

const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_WAIT_MS = 60 * 1000;

const hashCode = (email: string, code: string) => createHash('sha256').update(`${email}:${code}`).digest('hex');

export const isEmail = (v: unknown): v is string => typeof v === 'string' && /^\S+@\S+\.\S+$/.test(v.trim());
export const cleanEmail = (v: string) => v.trim().toLowerCase();

async function sendOtpEmail(to: string, code: string, purpose: OtpPurpose) {
  const { SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_USER || !SMTP_PASS) throw new Error('SMTP_USER / SMTP_PASS are not set');

  const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: SMTP_USER, pass: SMTP_PASS } });
  const action = purpose === 'signup' ? 'verify your email' : purpose === 'reset' ? 'reset your password' : 'change your password';
  await transporter.sendMail({
    from: `MacroTracker BD <${SMTP_USER}>`,
    to,
    subject: `Your MacroTracker BD code: ${code}`,
    text: `Use this code to ${action}: ${code}\n\nIt expires in 10 minutes. If you didn't ask for it, ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:24px">
        <h2 style="color:#4f46e5;margin:0 0 12px">MacroTracker BD</h2>
        <p>Use this code to ${action}:</p>
        <p style="font-size:32px;font-weight:bold;letter-spacing:6px;margin:16px 0">${code}</p>
        <p style="color:#64748b;font-size:13px">It expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>
      </div>`,
  });
}

/** Invalidates older codes, saves a new hashed 6-digit code and emails it. */
export async function issueOtp(email: string, purpose: OtpPurpose) {
  const latest = await prisma.emailOtp.findFirst({ where: { email, purpose }, orderBy: { createdAt: 'desc' } });
  if (latest && Date.now() - latest.createdAt.getTime() < RESEND_WAIT_MS) {
    throw new HttpError(429, 'Please wait a minute before asking for another code');
  }

  const code = String(randomInt(100000, 1000000));
  await prisma.emailOtp.updateMany({ where: { email, purpose, used: false }, data: { used: true } });
  const record = await prisma.emailOtp.create({
    data: { email, purpose, codeHash: hashCode(email, code), expiresAt: new Date(Date.now() + OTP_TTL_MS) },
  });

  try {
    await sendOtpEmail(email, code, purpose);
  } catch (err) {
    await prisma.emailOtp.delete({ where: { id: record.id } }).catch(() => undefined);
    console.error(err);
    throw new HttpError(502, 'Could not send the email. Please try again.');
  }
}

/** Checks the code and marks it used. Throws 400 if it is wrong, used or expired. */
export async function consumeOtp(email: string, purpose: OtpPurpose, code: unknown) {
  const invalid = new HttpError(400, 'Invalid or expired code');
  if (typeof code !== 'string' || !/^\d{6}$/.test(code.trim())) throw invalid;

  const record = await prisma.emailOtp.findFirst({
    where: { email, purpose, used: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });
  if (!record || record.codeHash !== hashCode(email, code.trim())) throw invalid;

  const claimed = await prisma.emailOtp.updateMany({ where: { id: record.id, used: false }, data: { used: true } });
  if (claimed.count === 0) throw invalid;
}
