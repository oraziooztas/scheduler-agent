import { google, gmail_v1, Auth } from 'googleapis';
import { DateTime } from 'luxon';
import type { TimeSlot } from './calendar.js';

/**
 * Formats a time slot in a readable Italian format.
 */
function formatTimeSlot(slot: TimeSlot, index: number): string {
  const dateStr = slot.start.toFormat('EEEE d MMMM yyyy', { locale: 'it' });
  const timeStr = slot.start.toFormat('HH:mm');
  const endTimeStr = slot.end.toFormat('HH:mm');
  return `${index}. ${dateStr} alle ${timeStr}-${endTimeStr}`;
}

/**
 * Creates email body with proposed time slots.
 */
export function createEmailBody(slots: TimeSlot[], recipientName?: string): { subject: string; body: string } {
  const greeting = recipientName ? `Gentile ${recipientName}` : 'Gentile,';

  const formattedSlots = slots.map((slot, idx) => formatTimeSlot(slot, idx + 1)).join('\n');

  const subject = 'Proposta di orari per un incontro';
  const body = `${greeting}

Vorrei fissare un incontro con lei. Le propongo i seguenti orari:

${formattedSlots}

Quale di questi orari le risulta più comodo?

Resto in attesa di un suo cortese riscontro.

Cordiali saluti`;

  return { subject, body };
}

/**
 * Creates a Gmail draft with the specified content.
 */
export async function createGmailDraft(
  auth: Auth.OAuth2Client,
  to: string,
  subject: string,
  body: string
): Promise<gmail_v1.Schema$Draft> {
  const gmail = google.gmail({ version: 'v1', auth });

  // Create the email message
  const message = [
    `To: ${to}`,
    `Subject: ${subject}`,
    'Content-Type: text/plain; charset=utf-8',
    '',
    body,
  ].join('\n');

  // Encode the message in base64url
  const encodedMessage = Buffer.from(message)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

  const response = await gmail.users.drafts.create({
    userId: 'me',
    requestBody: {
      message: {
        raw: encodedMessage,
      },
    },
  });

  return response.data;
}
