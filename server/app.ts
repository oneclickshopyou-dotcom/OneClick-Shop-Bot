import express, { type Request, type Response } from 'express';
import type { AutoReplyRule, MatchType, ReplyLanguage } from '../src/types.ts';
import { generateBotReply } from './botEngine.ts';
import {
  appendLog,
  clearLogs,
  createRule,
  deleteRule,
  getBusiness,
  getLogs,
  getRules,
  getStats,
  updateBusiness,
  updateRule,
} from './store.ts';
import {
  extractTextMessages,
  getIntegrationStatus,
  sendWhatsAppTextMessage,
  verifyWebhookChallenge,
  verifyWebhookSignature,
} from './whatsapp.ts';

interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

const VALID_MATCH_TYPES = new Set<MatchType>(['contains', 'exact', 'startsWith']);
const VALID_LANGUAGES = new Set<ReplyLanguage>(['auto', 'sinhala', 'singlish', 'english']);
const MAX_PROCESSED_IDS = 500;
const processedMessageIds = new Set<string>();

function rememberMessageId(id: string): boolean {
  if (processedMessageIds.has(id)) {
    return false;
  }
  processedMessageIds.add(id);
  if (processedMessageIds.size > MAX_PROCESSED_IDS) {
    const oldest = processedMessageIds.values().next().value;
    if (oldest) {
      processedMessageIds.delete(oldest);
    }
  }
  return true;
}

function resolveBaseUrl(req: Request): string {
  const netlifyUrl = process.env.URL?.trim();
  if (netlifyUrl && /^https?:\/\//i.test(netlifyUrl)) {
    return netlifyUrl.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = typeof protoHeader === 'string' ? protoHeader.split(',')[0].trim() : req.protocol;
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured) && !configured.includes('ais-dev-')) {
    return configured.replace(/\/+$/, '');
  }
  if (!host.includes('ais-dev-') && !host.includes('localhost')) {
    return `${proto}://${host}`;
  }
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  return `${proto}://${host}`;
}

function sanitizeString(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    return trimmed.slice(0, maxLength);
  }
  return trimmed;
}

function sanitizeKeywords(value: unknown): string[] | null {
  if (!Array.isArray(value)) return null;
  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0 && item.length <= 60)
    .slice(0, 25);
}

interface WebhookDiagnostic {
  timestamp: string;
  outcome: 'invalid_signature' | 'received_no_text' | 'processed' | 'send_failed' | 'paused';
  statusCode: number;
  messageCount: number;
  error?: string;
}

let lastWebhookDiagnostic: WebhookDiagnostic | null = null;

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', true);

  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        const rawReq = req as RawBodyRequest;
        if (!rawReq.rawBody) {
          rawReq.rawBody = Buffer.from(buf);
        }
      },
    })
  );

  // Meta WhatsApp Cloud API Webhook Verification
  app.get('/api/webhook', (req: Request, res: Response) => {
    const result = verifyWebhookChallenge(
      req.query['hub.mode'],
      req.query['hub.verify_token'],
      req.query['hub.challenge']
    );
    if (result.ok && result.challenge !== undefined) {
      res.status(200).type('text/plain').send(result.challenge);
      return;
    }
    res.status(result.status).json({ error: result.message || 'Verification failed' });
  });

  // Non-sensitive diagnostic check showing only the outcome of the last POST /api/webhook call
  app.get('/api/webhook-status', (_req: Request, res: Response) => {
    res.json({
      lastWebhook: lastWebhookDiagnostic,
      hasAppSecret: Boolean(process.env.WHATSAPP_APP_SECRET?.trim()),
    });
  });

  // Meta WhatsApp Cloud API Webhook Receiver
  // Awaited before returning so serverless runtimes (Netlify) finish sending the WhatsApp reply.
  app.post('/api/webhook', async (req: RawBodyRequest, res: Response) => {
    const signature = req.get('x-hub-signature-256');
    if (!verifyWebhookSignature(req.rawBody, signature)) {
      lastWebhookDiagnostic = {
        timestamp: new Date().toISOString(),
        outcome: 'invalid_signature',
        statusCode: 401,
        messageCount: 0,
        error: 'Signature header did not match WHATSAPP_APP_SECRET',
      };
      res.status(401).json({ error: 'Invalid webhook signature' });
      return;
    }

    const messages = extractTextMessages(req.body);
    if (messages.length === 0) {
      lastWebhookDiagnostic = {
        timestamp: new Date().toISOString(),
        outcome: 'received_no_text',
        statusCode: 200,
        messageCount: 0,
      };
    }

    for (const msg of messages) {
      if (!rememberMessageId(msg.id)) {
        continue;
      }
      const replyResult = await generateBotReply(msg.text);
      if (replyResult.matchedBy === 'paused') {
        lastWebhookDiagnostic = {
          timestamp: new Date().toISOString(),
          outcome: 'paused',
          statusCode: 200,
          messageCount: messages.length,
        };
        appendLog({
          source: 'whatsapp',
          sender: msg.from,
          incomingText: msg.text,
          replyText: '',
          matchedBy: 'paused',
          deliveryStatus: 'logged',
        });
        continue;
      }

      const sendResult = await sendWhatsAppTextMessage(msg.from, replyResult.replyText);
      lastWebhookDiagnostic = {
        timestamp: new Date().toISOString(),
        outcome: sendResult.sent ? 'processed' : 'send_failed',
        statusCode: 200,
        messageCount: messages.length,
        error: sendResult.error,
      };
      appendLog({
        source: 'whatsapp',
        sender: msg.from,
        incomingText: msg.text,
        replyText: replyResult.replyText,
        matchedBy: replyResult.matchedBy,
        matchedRuleName: replyResult.matchedRuleName,
        deliveryStatus: sendResult.sent ? 'sent' : 'failed',
        errorMessage: sendResult.error || replyResult.errorMessage,
      });
    }

    res.status(200).json({ status: 'received', count: messages.length });
  });

  // Full dashboard state (returns boolean integration flags only, never secrets)
  app.get('/api/state', (req: Request, res: Response) => {
    res.json({
      business: getBusiness(),
      rules: getRules(),
      logs: getLogs(),
      integration: getIntegrationStatus(resolveBaseUrl(req)),
      stats: getStats(),
    });
  });

  // Update business profile & bot settings
  app.put('/api/business', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const patch: Record<string, unknown> = {};

    const name = sanitizeString(body.name, 80);
    if (name !== null && name.length > 0) patch.name = name;

    const category = sanitizeString(body.category, 80);
    if (category !== null) patch.category = category;

    if (typeof body.language === 'string' && VALID_LANGUAGES.has(body.language as ReplyLanguage)) {
      patch.language = body.language;
    }
    if (typeof body.botActive === 'boolean') patch.botActive = body.botActive;
    if (typeof body.businessHoursEnabled === 'boolean') {
      patch.businessHoursEnabled = body.businessHoursEnabled;
    }
    if (typeof body.aiFallbackEnabled === 'boolean') {
      patch.aiFallbackEnabled = body.aiFallbackEnabled;
    }

    const open = sanitizeString(body.businessHoursOpen, 5);
    if (open && /^\d{2}:\d{2}$/.test(open)) patch.businessHoursOpen = open;

    const close = sanitizeString(body.businessHoursClose, 5);
    if (close && /^\d{2}:\d{2}$/.test(close)) patch.businessHoursClose = close;

    const timezone = sanitizeString(body.timezone, 50);
    if (timezone) patch.timezone = timezone;

    const greeting = sanitizeString(body.greetingMessage, 1000);
    if (greeting !== null) patch.greetingMessage = greeting;

    const away = sanitizeString(body.awayMessage, 1000);
    if (away !== null) patch.awayMessage = away;

    const fallback = sanitizeString(body.fallbackMessage, 1000);
    if (fallback !== null) patch.fallbackMessage = fallback;

    const aiInstructions = sanitizeString(body.aiInstructions, 2000);
    if (aiInstructions !== null) patch.aiInstructions = aiInstructions;

    const updated = updateBusiness(patch);
    res.json({ business: updated, stats: getStats() });
  });

  // Create keyword auto-reply rule
  app.post('/api/rules', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = sanitizeString(body.name, 80);
    const keywords = sanitizeKeywords(body.keywords);
    const replyText = sanitizeString(body.replyText, 1200);
    const matchType =
      typeof body.matchType === 'string' && VALID_MATCH_TYPES.has(body.matchType as MatchType)
        ? (body.matchType as MatchType)
        : 'contains';
    const priorityRaw = Number(body.priority);
    const priority = Number.isFinite(priorityRaw)
      ? Math.max(1, Math.min(999, Math.round(priorityRaw)))
      : 10;
    const enabled = typeof body.enabled === 'boolean' ? body.enabled : true;

    if (!name || !keywords || keywords.length === 0 || !replyText) {
      res.status(400).json({ error: 'Rule name, at least one keyword, and reply text are required.' });
      return;
    }

    const rule = createRule({ name, keywords, matchType, replyText, enabled, priority });
    res.status(201).json({ rule, stats: getStats() });
  });

  // Update keyword auto-reply rule
  app.put('/api/rules/:id', (req: Request, res: Response) => {
    const id = req.params.id;
    const body = (req.body ?? {}) as Record<string, unknown>;
    const patch: Partial<Omit<AutoReplyRule, 'id' | 'businessId'>> = {};

    const name = sanitizeString(body.name, 80);
    if (name !== null && name.length > 0) patch.name = name;

    if (body.keywords !== undefined) {
      const keywords = sanitizeKeywords(body.keywords);
      if (!keywords || keywords.length === 0) {
        res.status(400).json({ error: 'At least one keyword is required.' });
        return;
      }
      patch.keywords = keywords;
    }

    if (body.replyText !== undefined) {
      const replyText = sanitizeString(body.replyText, 1200);
      if (!replyText) {
        res.status(400).json({ error: 'Reply text cannot be empty.' });
        return;
      }
      patch.replyText = replyText;
    }

    if (typeof body.matchType === 'string' && VALID_MATCH_TYPES.has(body.matchType as MatchType)) {
      patch.matchType = body.matchType as MatchType;
    }
    if (typeof body.enabled === 'boolean') {
      patch.enabled = body.enabled;
    }
    if (body.priority !== undefined) {
      const priorityRaw = Number(body.priority);
      if (Number.isFinite(priorityRaw)) {
        patch.priority = Math.max(1, Math.min(999, Math.round(priorityRaw)));
      }
    }

    const updated = updateRule(id, patch);
    if (!updated) {
      res.status(404).json({ error: 'Rule not found.' });
      return;
    }
    res.json({ rule: updated, stats: getStats() });
  });

  // Delete rule
  app.delete('/api/rules/:id', (req: Request, res: Response) => {
    const deleted = deleteRule(req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Rule not found.' });
      return;
    }
    res.json({ deleted: true, stats: getStats() });
  });

  // Live Simulator (uses the exact same botEngine as the Meta webhook)
  app.post('/api/simulate', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const message = sanitizeString(body.message, 1000);
    const sender = sanitizeString(body.sender, 40) || 'Test Customer';
    if (!message) {
      res.status(400).json({ error: 'Please enter a message to test.' });
      return;
    }

    const replyResult = await generateBotReply(message);
    const log = appendLog({
      source: 'simulator',
      sender,
      incomingText: message,
      replyText: replyResult.replyText,
      matchedBy: replyResult.matchedBy,
      matchedRuleName: replyResult.matchedRuleName,
      deliveryStatus: replyResult.matchedBy === 'error' ? 'failed' : 'simulated',
      errorMessage: replyResult.errorMessage,
    });

    res.json({
      log,
      stats: getStats(),
      ruleHitId: replyResult.ruleHitId,
    });
  });

  // Clear logs
  app.delete('/api/logs', (_req: Request, res: Response) => {
    clearLogs();
    res.json({ cleared: true, stats: getStats() });
  });

  return app;
}
