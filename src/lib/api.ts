import type {
  AppStateResponse,
  AutoReplyRule,
  BusinessProfile,
  DashboardStats,
  MatchType,
  SimulateResponse,
} from '../types.ts';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export function fetchAppState(): Promise<AppStateResponse> {
  return requestJson<AppStateResponse>('/api/state');
}

export function saveBusinessProfile(
  patch: Partial<BusinessProfile>
): Promise<{ business: BusinessProfile; stats: DashboardStats }> {
  return requestJson('/api/business', {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export interface RuleInput {
  name: string;
  keywords: string[];
  matchType: MatchType;
  replyText: string;
  enabled: boolean;
  priority: number;
}

export function createAutoReplyRule(
  input: RuleInput
): Promise<{ rule: AutoReplyRule; stats: DashboardStats }> {
  return requestJson('/api/rules', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateAutoReplyRule(
  id: string,
  patch: Partial<RuleInput>
): Promise<{ rule: AutoReplyRule; stats: DashboardStats }> {
  return requestJson(`/api/rules/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export function deleteAutoReplyRule(id: string): Promise<{ deleted: boolean; stats: DashboardStats }> {
  return requestJson(`/api/rules/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function simulateIncomingMessage(
  message: string,
  sender = 'Test Customer'
): Promise<SimulateResponse> {
  return requestJson('/api/simulate', {
    method: 'POST',
    body: JSON.stringify({ message, sender }),
  });
}

export function clearMessageLogs(): Promise<{ cleared: boolean; stats: DashboardStats }> {
  return requestJson('/api/logs', {
    method: 'DELETE',
  });
}
