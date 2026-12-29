import crypto from 'node:crypto';
import type { IntegrationStatus } from '../src/types.ts';
import { isGeminiConfigured } from './botEngine.ts';

function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export function getIntegrationStatus(baseUrl: string): IntegrationStatus {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  return {
    webhookVerifyTokenConfigured: Boolean(process.env.WHATSAPP_VERIFY_TOKEN?.trim()),
    accessTokenConfigured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN?.trim()),
    phoneNumberIdConfigured: Boolean(process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()),
    appSecretConfigured: Boolean(process.env.WHATSAPP_APP_SECRET?.trim()),
    geminiConfigured: isGeminiConfigured(),
    webhookUrl: `${cleanBase}/api/webhook`,
  };
}

export function verifyWebhookChallenge(
  mode: unknown,
  token: unknown,
  challenge: unknown
): { ok: boolean; challenge?: string; status: number; message?: string } {
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (!expectedToken) {
    return {
      ok: false,
      status: 503,
      message: 'WHATSAPP_VERIFY_TOKEN is not configured on the server.',
    };
  }
  if (mode === 'subscribe' && typeof token === 'string' && typeof challenge === 'string') {
    if (safeTimingEqual(token, expectedToken)) {
      return { ok: true, challenge, status: 200 };
    }
  }
  return { ok: false, status: 403, message: 'Webhook verification failed.' };
}

export function verifyWebhookSignature(rawBody: Buffer | undefined, signatureHeader: string | undefined): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!appSecret) {
    return true;
  }
  if (!rawBody || !signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const expected =
    'sha256=' + crypto.createHmac('sha256', appSecret).update(rawBody).digest('hex');
  return safeTimingEqual(signatureHeader, expected);
}

export interface IncomingWhatsAppMessage {
  id: string;
  from: string;
  text: string;
}

export function extractTextMessages(payload: unknown): IncomingWhatsAppMessage[] {
  const results: IncomingWhatsAppMessage[] = [];
  if (!payload || typeof payload !== 'object') {
    return results;
  }
  const body = payload as {
    object?: string;
    entry?: Array<{
      changes?: Array<{
        value?: {
          messages?: Array<{
            id?: string;
            from?: string;
            type?: string;
            text?: { body?: string };
          }>;
        };
      }>;
    }>;
  };

  if (body.object !== 'whatsapp_business_account' || !Array.isArray(body.entry)) {
    return results;
  }

  for (const entry of body.entry) {
    if (!Array.isArray(entry.changes)) continue;
    for (const change of entry.changes) {
      const messages = change.value?.messages;
      if (!Array.isArray(messages)) continue;
      for (const msg of messages) {
        if (
          msg.type === 'text' &&
          typeof msg.id === 'string' &&
          typeof msg.from === 'string' &&
          typeof msg.text?.body === 'string'
        ) {
          results.push({
            id: msg.id,
            from: msg.from,
            text: msg.text.body,
          });
        }
      }
    }
  }
  return results;
}

export async function sendWhatsAppTextMessage(
  to: string,
  text: string
): Promise<{ sent: boolean; error?: string }> {
  const rawAccessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim() ?? '';
  const accessToken = rawAccessToken.replace(/^Bearer\s+/i, '').trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!accessToken || !phoneNumberId) {
    return {
      sent: false,
      error: 'WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not configured.',
    };
  }

  const endpoint = `https://graph.facebook.com/v25.0/${encodeURIComponent(phoneNumberId)}/messages`;
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'text',
        text: {
          preview_url: false,
          body: text,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => '');
      return {
        sent: false,
        error: `Meta Graph API returned ${response.status}: ${errText.slice(0, 200)}`,
      };
    }
    return { sent: true };
  } catch (error) {
    return {
      sent: false,
      error: error instanceof Error ? error.message : 'Failed to send WhatsApp message.',
    };
  }
}
