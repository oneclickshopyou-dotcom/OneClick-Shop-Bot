export type MatchType = 'contains' | 'exact' | 'startsWith';

export type ReplyLanguage = 'auto' | 'sinhala' | 'singlish' | 'english';

export type LogSource = 'whatsapp' | 'simulator';

export type MatchedBy = 'rule' | 'away' | 'greeting' | 'ai' | 'fallback' | 'paused' | 'error';

export interface BusinessProfile {
  businessId: string;
  name: string;
  category: string;
  language: ReplyLanguage;
  botActive: boolean;
  businessHoursEnabled: boolean;
  businessHoursOpen: string;
  businessHoursClose: string;
  timezone: string;
  greetingMessage: string;
  awayMessage: string;
  fallbackMessage: string;
  aiFallbackEnabled: boolean;
  aiInstructions: string;
  updatedAt: string;
}

export interface AutoReplyRule {
  id: string;
  businessId: string;
  name: string;
  keywords: string[];
  matchType: MatchType;
  replyText: string;
  enabled: boolean;
  priority: number;
  hitCount: number;
  updatedAt: string;
}

export interface MessageLog {
  id: string;
  businessId: string;
  source: LogSource;
  sender: string;
  incomingText: string;
  replyText: string;
  matchedBy: MatchedBy;
  matchedRuleName?: string;
  deliveryStatus: 'simulated' | 'sent' | 'logged' | 'failed';
  errorMessage?: string;
  timestamp: string;
}

export interface IntegrationStatus {
  webhookVerifyTokenConfigured: boolean;
  accessTokenConfigured: boolean;
  phoneNumberIdConfigured: boolean;
  appSecretConfigured: boolean;
  geminiConfigured: boolean;
  webhookUrl: string;
}

export interface DashboardStats {
  totalMessages: number;
  activeRules: number;
  totalRules: number;
  ruleMatches: number;
  aiReplies: number;
  whatsappMessages: number;
  simulatorMessages: number;
}

export interface AppStateResponse {
  business: BusinessProfile;
  rules: AutoReplyRule[];
  logs: MessageLog[];
  integration: IntegrationStatus;
  stats: DashboardStats;
}

export interface SimulateResponse {
  log: MessageLog;
  stats: DashboardStats;
  ruleHitId?: string;
}
