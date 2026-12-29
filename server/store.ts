import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { AutoReplyRule, BusinessProfile, DashboardStats, MessageLog } from '../src/types.ts';

export const DEFAULT_BUSINESS_ID = 'default';

interface BotStoreData {
  business: BusinessProfile;
  rules: AutoReplyRule[];
  logs: MessageLog[];
}

const IS_SERVERLESS = Boolean(process.env.NETLIFY || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR = IS_SERVERLESS
  ? path.resolve('/tmp', 'wabot-data')
  : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'bot-store.json');

function assertSafeStorePath(targetPath: string): void {
  const normalizedBase = DATA_DIR + path.sep;
  if (!targetPath.startsWith(normalizedBase)) {
    throw new Error('Invalid store file path');
  }
}

function createInitialData(): BotStoreData {
  const now = new Date().toISOString();
  return {
    business: {
      businessId: DEFAULT_BUSINESS_ID,
      name: 'OneClick Shop',
      category: 'Retail & Online Store',
      language: 'auto',
      botActive: true,
      businessHoursEnabled: false,
      businessHoursOpen: '09:00',
      businessHoursClose: '20:00',
      timezone: 'Asia/Colombo',
      greetingMessage:
        'ආයුබෝවන්! OneClick Shop වෙත සාදරයෙන් පිළිගනිමු.\n\nඔබට උදව් කළ හැකි ආකාරය තෝරන්න:\n• මිල ගණන් දැනගන්න "price" ලෙස එවන්න\n• Delivery විස්තර සඳහා "delivery" ලෙස එවන්න\n• අපේ ලිපිනය සහ වේලාවන් සඳහා "location" ලෙස එවන්න\n• ඇණවුමක් දැමීමට "order" ලෙස එවන්න',
      awayMessage:
        'සමාවෙන්න, දැනට අපේ කාර්යාල වේලාව අවසන්. උදෑසන 9:00 න් පසු අපේ නියෝජිතයෙක් ඔබට පිළිතුරු ලබා දෙනු ඇත. ස්තුතියි!',
      fallbackMessage:
        'ඔබගේ පණිවිඩයට ස්තුතියි! අපගේ කණ්ඩායම හැකි ඉක්මනින් ඔබට පිළිතුරු ලබා දෙනු ඇත. ඉක්මන් තොරතුරු සඳහා "price", "delivery" හෝ "order" ලෙස එවන්න.',
      aiFallbackEnabled: true,
      aiInstructions:
        'You are the friendly WhatsApp customer support assistant for OneClick Shop in Sri Lanka. Reply concisely (2-4 short sentences, suitable for WhatsApp). Match the customer language: Sinhala script for Sinhala, Singlish for Singlish, English for English. Island-wide delivery takes 2-3 working days (Colombo Rs. 350, outstation Rs. 450). Cash on Delivery and bank transfer are accepted. Opening hours are 9:00 AM to 8:00 PM daily. If a customer asks for an exact product price not listed, politely ask which product name they need so a team member can confirm.',
      updatedAt: now,
    },
    rules: [
      {
        id: 'rule-greeting',
        businessId: DEFAULT_BUSINESS_ID,
        name: 'Greeting & Main Menu',
        keywords: ['hi', 'hello', 'hey', 'ayubowan', 'ආයුබෝවන්', 'menu', 'start'],
        matchType: 'exact',
        replyText:
          'ආයුබෝවන්! OneClick Shop වෙත සාදරයෙන් පිළිගනිමු.\n\n• මිල ගණන් — "price"\n• Delivery විස්තර — "delivery"\n• ලිපිනය සහ වේලාවන් — "location"\n• ඇණවුම් කරන්න — "order"\n• නියෝජිතයෙක් සමඟ කතා කරන්න — "agent"',
        enabled: true,
        priority: 1,
        hitCount: 0,
        updatedAt: now,
      },
      {
        id: 'rule-price',
        businessId: DEFAULT_BUSINESS_ID,
        name: 'Prices & Packages',
        keywords: ['price', 'mila', 'ganan', 'cost', 'package', 'මිල', 'ගාන', 'කීයද'],
        matchType: 'contains',
        replyText:
          'අපේ භාණ්ඩවල මිල ගණන් සහ විස්තර දැනගන්න ඔබට අවශ්‍ය භාණ්ඩයේ නම හෝ පින්තූරය මෙතන එවන්න. අපේ කණ්ඩායම ඉක්මනින්ම නිවැරදි මිල දැනුම් දෙනු ඇත.',
        enabled: true,
        priority: 2,
        hitCount: 0,
        updatedAt: now,
      },
      {
        id: 'rule-delivery',
        businessId: DEFAULT_BUSINESS_ID,
        name: 'Delivery Information',
        keywords: ['delivery', 'courier', 'ship', 'cod', 'cash on delivery', 'ඩිලිවරි'],
        matchType: 'contains',
        replyText:
          'Island-wide Delivery ලබාගත හැක!\n\n• කොළඹ අවට: Rs. 350 (වැඩ කරන දින 1-2)\n• පිට පළාත්: Rs. 450 (වැඩ කරන දින 2-3)\n• Cash on Delivery (COD) සහ Bank Transfer දෙකම පිළිගනිමු.',
        enabled: true,
        priority: 3,
        hitCount: 0,
        updatedAt: now,
      },
      {
        id: 'rule-location',
        businessId: DEFAULT_BUSINESS_ID,
        name: 'Location & Opening Hours',
        keywords: ['location', 'address', 'koheda', 'open', 'hours', 'time', 'ලිපිනය', 'කොහෙද'],
        matchType: 'contains',
        replyText:
          'අපි දිනපතා උදෑසන 9:00 සිට රාත්‍රී 8:00 දක්වා විවෘතයි.\n\nවැඩි විස්තර හෝ නිවැරදි ලිපිනය සඳහා Google Maps link එක ඉල්ලා සිටින්න.',
        enabled: true,
        priority: 4,
        hitCount: 0,
        updatedAt: now,
      },
      {
        id: 'rule-order',
        businessId: DEFAULT_BUSINESS_ID,
        name: 'Place an Order',
        keywords: ['order', 'buy', 'ganna', 'ඇණවුම්', 'ඕඩර්'],
        matchType: 'contains',
        replyText:
          'ඇණවුමක් දැමීමට කරුණාකර පහත විස්තර එවන්න:\n\n1. නම:\n2. ලිපිනය:\n3. දුරකථන අංකය:\n4. අවශ්‍ය භාණ්ඩය සහ ප්‍රමාණය:\n\nඅපි ඉක්මනින්ම ඔබේ ඇණවුම confirm කරන්නම්!',
        enabled: true,
        priority: 5,
        hitCount: 0,
        updatedAt: now,
      },
    ],
    logs: [],
  };
}

let cachedStore: BotStoreData | null = null;

function ensureLoaded(): BotStoreData {
  if (cachedStore) {
    return cachedStore;
  }
  assertSafeStorePath(STORE_PATH);
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<BotStoreData>;
      if (parsed.business && Array.isArray(parsed.rules) && Array.isArray(parsed.logs)) {
        cachedStore = {
          business: parsed.business,
          rules: parsed.rules,
          logs: parsed.logs,
        };
        return cachedStore;
      }
    } catch {
      // Fall back to clean initial state if file is unreadable.
    }
  }
  cachedStore = createInitialData();
  persistStore(cachedStore);
  return cachedStore;
}

function persistStore(data: BotStoreData): void {
  assertSafeStorePath(STORE_PATH);
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = path.resolve(DATA_DIR, `bot-store.${crypto.randomUUID()}.tmp`);
  assertSafeStorePath(tempPath);
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

export function getBusiness(): BusinessProfile {
  return ensureLoaded().business;
}

export function updateBusiness(patch: Partial<BusinessProfile>): BusinessProfile {
  const data = ensureLoaded();
  data.business = {
    ...data.business,
    ...patch,
    businessId: DEFAULT_BUSINESS_ID,
    updatedAt: new Date().toISOString(),
  };
  persistStore(data);
  return data.business;
}

export function getRules(): AutoReplyRule[] {
  const data = ensureLoaded();
  return [...data.rules].sort((a, b) => a.priority - b.priority || a.name.localeCompare(b.name));
}

export function createRule(
  input: Omit<AutoReplyRule, 'id' | 'businessId' | 'hitCount' | 'updatedAt'>
): AutoReplyRule {
  const data = ensureLoaded();
  const rule: AutoReplyRule = {
    ...input,
    id: `rule-${crypto.randomUUID().slice(0, 8)}`,
    businessId: DEFAULT_BUSINESS_ID,
    hitCount: 0,
    updatedAt: new Date().toISOString(),
  };
  data.rules.push(rule);
  persistStore(data);
  return rule;
}

export function updateRule(
  id: string,
  patch: Partial<Omit<AutoReplyRule, 'id' | 'businessId'>>
): AutoReplyRule | null {
  const data = ensureLoaded();
  const index = data.rules.findIndex((r) => r.id === id);
  if (index === -1) {
    return null;
  }
  data.rules[index] = {
    ...data.rules[index],
    ...patch,
    id: data.rules[index].id,
    businessId: DEFAULT_BUSINESS_ID,
    updatedAt: new Date().toISOString(),
  };
  persistStore(data);
  return data.rules[index];
}

export function incrementRuleHit(id: string): void {
  const data = ensureLoaded();
  const rule = data.rules.find((r) => r.id === id);
  if (rule) {
    rule.hitCount += 1;
    persistStore(data);
  }
}

export function deleteRule(id: string): boolean {
  const data = ensureLoaded();
  const next = data.rules.filter((r) => r.id !== id);
  if (next.length === data.rules.length) {
    return false;
  }
  data.rules = next;
  persistStore(data);
  return true;
}

export function getLogs(): MessageLog[] {
  return ensureLoaded().logs;
}

export function appendLog(entry: Omit<MessageLog, 'id' | 'businessId' | 'timestamp'>): MessageLog {
  const data = ensureLoaded();
  const log: MessageLog = {
    ...entry,
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    businessId: DEFAULT_BUSINESS_ID,
    timestamp: new Date().toISOString(),
  };
  data.logs.unshift(log);
  if (data.logs.length > 200) {
    data.logs = data.logs.slice(0, 200);
  }
  persistStore(data);
  return log;
}

export function clearLogs(): void {
  const data = ensureLoaded();
  data.logs = [];
  persistStore(data);
}

export function getStats(): DashboardStats {
  const data = ensureLoaded();
  return {
    totalMessages: data.logs.length,
    activeRules: data.rules.filter((r) => r.enabled).length,
    totalRules: data.rules.length,
    ruleMatches: data.logs.filter((l) => l.matchedBy === 'rule').length,
    aiReplies: data.logs.filter((l) => l.matchedBy === 'ai').length,
    whatsappMessages: data.logs.filter((l) => l.source === 'whatsapp').length,
    simulatorMessages: data.logs.filter((l) => l.source === 'simulator').length,
  };
}
