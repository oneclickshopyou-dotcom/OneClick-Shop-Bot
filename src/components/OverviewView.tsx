import { ArrowRight, Check, Copy, Pause, Play } from 'lucide-react';
import { useState } from 'react';
import type {
  BusinessProfile,
  DashboardStats,
  IntegrationStatus,
  MessageLog,
} from '../types.ts';

export type NavTab = 'overview' | 'rules' | 'simulator' | 'business' | 'logs' | 'setup';

interface OverviewViewProps {
  business: BusinessProfile;
  stats: DashboardStats;
  logs: MessageLog[];
  integration: IntegrationStatus;
  onToggleBot: () => Promise<void>;
  onNavigate: (tab: NavTab) => void;
}

function formatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function formatMatchedLabel(log: MessageLog): string {
  if (log.matchedBy === 'rule') {
    return log.matchedRuleName ? `Rule · ${log.matchedRuleName}` : 'Keyword rule';
  }
  if (log.matchedBy === 'ai') return 'AI reply';
  if (log.matchedBy === 'away') return 'Away message';
  if (log.matchedBy === 'greeting') return 'Greeting';
  if (log.matchedBy === 'paused') return 'Bot paused';
  if (log.matchedBy === 'error') return 'AI fallback error';
  return 'Default fallback';
}

export function OverviewView({
  business,
  stats,
  logs,
  integration,
  onToggleBot,
  onNavigate,
}: OverviewViewProps) {
  const [copied, setCopied] = useState(false);
  const [toggling, setToggling] = useState(false);

  const metaReady =
    integration.webhookVerifyTokenConfigured &&
    integration.accessTokenConfigured &&
    integration.phoneNumberIdConfigured;

  const recentLogs = logs.slice(0, 6);

  async function handleToggle() {
    setToggling(true);
    try {
      await onToggleBot();
    } finally {
      setToggling(false);
    }
  }

  async function copyWebhook() {
    try {
      await navigator.clipboard.writeText(integration.webhookUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable in restricted browser context.
    }
  }

  return (
    <div className="space-y-8">
      {/* Top workspace summary band */}
      <section className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="text-sm text-[#52605A]">
            Single-business workspace · {business.category}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111815] sm:text-3xl">
            {business.name}
          </h1>
          <p className="text-sm text-[#52605A]">
            {business.botActive ? 'Auto-reply engine active' : 'Auto-reply engine paused'}
            <span aria-hidden="true" className="mx-2 text-[#B8C2BD]">·</span>
            {metaReady ? 'Meta Cloud API configured' : 'Test in Simulator until Meta keys are set'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggle}
            disabled={toggling}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#E3E7E4] bg-white px-4 py-2 text-sm font-medium text-[#111815] transition-colors hover:bg-[#F1F4F2] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {business.botActive ? (
              <>
                <Pause className="h-4 w-4 text-[#52605A]" />
                Pause Bot
              </>
            ) : (
              <>
                <Play className="h-4 w-4 text-[#0E6F4E]" />
                Resume Bot
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('simulator')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0E6F4E] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0B5A3F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Test in Simulator
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Single-row hairline KPI strip (real server counts) */}
      <section className="grid grid-cols-2 divide-y divide-[#E3E7E4] rounded-xl border border-[#E3E7E4] bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <div className="p-5">
          <p className="text-xs font-medium text-[#52605A]">Messages Handled</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#111815] tabular-nums">
            {stats.totalMessages}
          </p>
          <p className="mt-1 text-xs text-[#52605A] tabular-nums">
            {stats.whatsappMessages} WhatsApp · {stats.simulatorMessages} test
          </p>
        </div>

        <div className="p-5 border-l border-[#E3E7E4] lg:border-l-0">
          <p className="text-xs font-medium text-[#52605A]">Active Rules</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#111815] tabular-nums">
            {stats.activeRules}
          </p>
          <p className="mt-1 text-xs text-[#52605A] tabular-nums">
            of {stats.totalRules} total rules
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[#52605A]">Keyword Matches</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#111815] tabular-nums">
            {stats.ruleMatches}
          </p>
          <p className="mt-1 text-xs text-[#52605A]">
            Instant rule responses
          </p>
        </div>

        <div className="p-5 border-l border-[#E3E7E4] lg:border-l-0">
          <p className="text-xs font-medium text-[#52605A]">AI Fallback Replies</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#111815] tabular-nums">
            {stats.aiReplies}
          </p>
          <p className="mt-1 text-xs text-[#52605A]">
            {business.aiFallbackEnabled && integration.geminiConfigured
              ? 'Enabled when no rule matches'
              : business.aiFallbackEnabled
              ? 'Key not configured'
              : 'Disabled in settings'}
          </p>
        </div>
      </section>

      {/* Main split: Recent messages + Quick Setup Checklist */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 lg:items-start">
        <section className="lg:col-span-2 rounded-xl border border-[#E3E7E4] bg-white">
          <div className="flex items-center justify-between border-b border-[#E3E7E4] px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-[#111815]">Recent Conversations</h2>
              <p className="text-xs text-[#52605A]">Latest incoming messages and automated replies</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('logs')}
              className="text-sm font-medium text-[#0E6F4E] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all
            </button>
          </div>

          {recentLogs.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-[#111815]">No messages yet</p>
              <p className="mt-1 text-sm text-[#52605A]">
                Send a test message in the Simulator or connect your Meta WhatsApp webhook.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('simulator')}
                className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-[#E3E7E4] bg-white px-4 py-2 text-sm font-medium text-[#111815] transition-colors hover:bg-[#F7F8F7] cursor-pointer"
              >
                Open Live Simulator
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E3E7E4] text-xs font-medium text-[#52605A]">
                    <th className="px-5 py-3 font-medium">Customer</th>
                    <th className="px-5 py-3 font-medium">Message</th>
                    <th className="px-5 py-3 font-medium">Matched By</th>
                    <th className="px-5 py-3 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E7E4]">
                  {recentLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#F7F8F7]/70">
                      <td className="px-5 py-3 whitespace-nowrap">
                        <div className="font-medium text-[#111815]">{log.sender}</div>
                        <div className="text-xs text-[#52605A]">
                          {log.source === 'whatsapp' ? 'WhatsApp' : 'Simulator'}
                        </div>
                      </td>
                      <td className="px-5 py-3 max-w-[260px]">
                        <p className="truncate text-[#111815]">{log.incomingText}</p>
                        <p className="truncate text-xs text-[#52605A]">
                          {log.replyText || 'No reply sent'}
                        </p>
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-xs text-[#52605A]">
                        {formatMatchedLabel(log)}
                      </td>
                      <td className="px-5 py-3 whitespace-nowrap text-right font-mono text-xs text-[#52605A] tabular-nums">
                        {formatTime(log.timestamp)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Connection checklist */}
        <section className="rounded-xl border border-[#E3E7E4] bg-white p-5 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#111815]">Launch Checklist</h2>
            <p className="text-xs text-[#52605A]">Steps to connect your real business number</p>
          </div>

          <ol className="space-y-4 text-sm">
            <li className="flex items-start gap-3">
              <span className="mt-0.5 font-mono text-xs font-medium text-[#0E6F4E]">01</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[#111815]">
                  Customize rules &amp; business profile
                </p>
                <p className="mt-0.5 text-xs text-[#52605A]">
                  {stats.activeRules} active rules ready ·{' '}
                  <button
                    type="button"
                    onClick={() => onNavigate('rules')}
                    className="text-[#0E6F4E] hover:underline cursor-pointer"
                  >
                    Edit rules
                  </button>
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="mt-0.5 font-mono text-xs font-medium text-[#0E6F4E]">02</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[#111815]">
                  Set WhatsApp secrets on the server
                </p>
                <p className="mt-0.5 text-xs text-[#52605A]">
                  {metaReady ? 'All required keys configured' : 'Missing Meta API keys in Secrets panel'}
                </p>
              </div>
            </li>

            <li className="flex items-start gap-3">
              <span className="mt-0.5 font-mono text-xs font-medium text-[#0E6F4E]">03</span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-[#111815]">
                  Paste Webhook URL into Meta Dashboard
                </p>
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#E3E7E4] bg-[#F7F8F7] px-3 py-2">
                  <code className="min-w-0 flex-1 truncate font-mono text-xs text-[#111815]">
                    {integration.webhookUrl}
                  </code>
                  <button
                    type="button"
                    onClick={copyWebhook}
                    aria-label="Copy webhook URL"
                    className="shrink-0 text-[#52605A] hover:text-[#111815] cursor-pointer"
                  >
                    {copied ? <Check className="h-4 w-4 text-[#0E6F4E]" /> : <Copy className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </li>
          </ol>

          <button
            type="button"
            onClick={() => onNavigate('setup')}
            className="w-full min-h-[40px] rounded-lg border border-[#E3E7E4] bg-white px-4 py-2 text-sm font-medium text-[#111815] transition-colors hover:bg-[#F7F8F7] cursor-pointer"
          >
            සිංහල Setup Guide බලන්න
          </button>
        </section>
      </div>
    </div>
  );
}
