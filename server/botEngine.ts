import { GoogleGenAI } from '@google/genai';
import type { AutoReplyRule, BusinessProfile, MatchedBy } from '../src/types.ts';
import { getBusiness, getRules, incrementRuleHit } from './store.ts';

let geminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return geminiClient;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function isWithinBusinessHours(business: BusinessProfile): boolean {
  if (!business.businessHoursEnabled) {
    return true;
  }
  try {
    const formatter = new Intl.DateTimeFormat('en-GB', {
      timeZone: business.timezone || 'Asia/Colombo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const current = formatter.format(new Date());
    const open = business.businessHoursOpen || '09:00';
    const close = business.businessHoursClose || '20:00';
    if (open <= close) {
      return current >= open && current <= close;
    }
    return current >= open || current <= close;
  } catch {
    return true;
  }
}

function normalizeMessage(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

function matchRule(text: string, rules: AutoReplyRule[]): AutoReplyRule | null {
  const normalized = normalizeMessage(text);
  const enabledRules = rules.filter((r) => r.enabled);
  for (const rule of enabledRules) {
    for (const rawKeyword of rule.keywords) {
      const keyword = normalizeMessage(rawKeyword);
      if (!keyword) continue;
      if (rule.matchType === 'exact' && normalized === keyword) {
        return rule;
      }
      if (rule.matchType === 'startsWith' && normalized.startsWith(keyword)) {
        return rule;
      }
      if (rule.matchType === 'contains' && normalized.includes(keyword)) {
        return rule;
      }
    }
  }
  return null;
}

function buildLanguageInstruction(language: BusinessProfile['language']): string {
  if (language === 'sinhala') {
    return 'Always reply in clear, polite Sinhala Unicode script (සිංහල).';
  }
  if (language === 'singlish') {
    return 'Always reply in polite, easy-to-read Singlish (Sinhala written in English letters).';
  }
  if (language === 'english') {
    return 'Always reply in clear, polite English.';
  }
  return 'Detect the language of the customer message and match it naturally (Sinhala script for Sinhala, Singlish for Singlish, English for English).';
}

export interface ReplyResult {
  replyText: string;
  matchedBy: MatchedBy;
  matchedRuleName?: string;
  ruleHitId?: string;
  errorMessage?: string;
}

export async function generateBotReply(incomingText: string): Promise<ReplyResult> {
  const business = getBusiness();
  const cleanText = incomingText.trim();

  if (!cleanText) {
    return {
      replyText: business.greetingMessage,
      matchedBy: 'greeting',
    };
  }

  if (!business.botActive) {
    return {
      replyText: 'Auto-reply bot is currently paused. Enable Bot Active to send automated replies.',
      matchedBy: 'paused',
    };
  }

  if (business.businessHoursEnabled && !isWithinBusinessHours(business)) {
    return {
      replyText: business.awayMessage,
      matchedBy: 'away',
    };
  }

  const matchedRule = matchRule(cleanText, getRules());
  if (matchedRule) {
    incrementRuleHit(matchedRule.id);
    return {
      replyText: matchedRule.replyText,
      matchedBy: 'rule',
      matchedRuleName: matchedRule.name,
      ruleHitId: matchedRule.id,
    };
  }

  if (business.aiFallbackEnabled) {
    const ai = getGeminiClient();
    if (!ai) {
      return {
        replyText: business.fallbackMessage,
        matchedBy: 'fallback',
        errorMessage: 'AI fallback is enabled, but GEMINI_API_KEY is not configured on the server.',
      };
    }

    try {
      const systemInstruction = [
        `Business Name: ${business.name}`,
        `Business Category: ${business.category}`,
        buildLanguageInstruction(business.language),
        business.aiInstructions,
        'Keep the reply short and natural for WhatsApp (max 5 lines). Never invent prices or promises not provided in the business instructions.',
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: cleanText,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        return {
          replyText: business.fallbackMessage,
          matchedBy: 'error',
          errorMessage: 'AI returned an empty response.',
        };
      }

      return {
        replyText: reply,
        matchedBy: 'ai',
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate AI reply.';
      return {
        replyText: business.fallbackMessage,
        matchedBy: 'error',
        errorMessage: message,
      };
    }
  }

  return {
    replyText: business.fallbackMessage,
    matchedBy: 'fallback',
  };
}
