/**
 * Mail, through Resend's HTTP API and nothing else.
 *
 * No SMTP client, no template engine: two messages, both plain text, both
 * written here. Without `RESEND_API_KEY` the message is logged and reported as
 * sent, which is what local development wants and what a misconfigured
 * deployment must not silently do — so `/api/health` reports the transport,
 * and the console shows it.
 */
export type MailTransport = 'resend' | 'log';

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export function mailTransport(): MailTransport {
  return process.env.RESEND_API_KEY ? 'resend' : 'log';
}

export async function sendMail(message: MailMessage): Promise<{ ok: boolean; transport: MailTransport; error?: string }> {
  const transport = mailTransport();
  if (transport === 'log') {
    console.info(`[mtd] mail (not sent, no RESEND_API_KEY) → ${message.to}: ${message.subject}`);
    return { ok: true, transport };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM ?? 'Mark The Date <reminders@mtd.name.ng>',
        to: [message.to],
        subject: message.subject,
        text: message.text,
      }),
    });
    if (!response.ok) {
      const body = (await response.text()).slice(0, 200);
      return { ok: false, transport, error: `Resend ${response.status}: ${body}` };
    }
    return { ok: true, transport };
  } catch (error) {
    return { ok: false, transport, error: error instanceof Error ? error.message : 'unknown mail error' };
  }
}

export function magicLinkMessage(email: string, link: string, minutes: number): MailMessage {
  return {
    to: email,
    subject: 'Your Mark The Date sign-in link',
    text: [
      'Someone asked to sign in to Mark The Date with this address.',
      '',
      link,
      '',
      `The link works once, for ${minutes} minutes. If it was not you, ignore this email — nothing has changed.`,
      '',
      'Mark The Date · mtd.name.ng',
    ].join('\n'),
  };
}

export function reminderMessage(email: string, label: string | null, fireAt: string, unsubscribe: string): MailMessage {
  const when = new Date(fireAt);
  const human = when.toDateString();
  return {
    to: email,
    subject: label ? `${label} — a reminder` : 'A reminder from your calendar',
    text: [
      label ?? 'A date you asked to be reminded about',
      '',
      label ? `You asked to be reminded on ${human}.` : `You asked to be reminded on ${human}. The date itself never left your device.`,
      '',
      'Open the app: https://mtd.name.ng/',
      '',
      `Stop these emails: ${unsubscribe}`,
      '',
      'Mark The Date · mtd.name.ng',
    ].join('\n'),
  };
}
