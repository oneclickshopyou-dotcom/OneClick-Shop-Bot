import {
  BookOpen,
  Building2,
  LayoutDashboard,
  ListChecks,
  Menu,
  MessageSquareText,
  ScrollText,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { BusinessSettingsView } from './components/BusinessSettingsView.tsx';
import { LogsView } from './components/LogsView.tsx';
import { type NavTab, OverviewView } from './components/OverviewView.tsx';
import { RulesView } from './components/RulesView.tsx';
import { SetupGuideView } from './components/SetupGuideView.tsx';
import { SimulatorView } from './components/SimulatorView.tsx';
import {
  clearMessageLogs,
  createAutoReplyRule,
  deleteAutoReplyRule,
  fetchAppState,
  type RuleInput,
  saveBusinessProfile,
  simulateIncomingMessage,
  updateAutoReplyRule,
} from './lib/api.ts';
import type { AppStateResponse, BusinessProfile, MessageLog } from './types.ts';

interface NavItem {
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'rules', label: 'Auto-Reply Rules', icon: ListChecks },
  { id: 'simulator', label: 'Live Simulator', icon: MessageSquareText },
  { id: 'business', label: 'Business & AI', icon: Building2 },
  { id: 'logs', label: 'Message Logs', icon: ScrollText },
  { id: 'setup', label: 'Setup Guide', icon: BookOpen },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [state, setState] = useState<AppStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadState = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchAppState();
      setState(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load workspace data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState]);

  async function handleSaveBusiness(patch: Partial<BusinessProfile>) {
    const res = await saveBusinessProfile(patch);
    setState((prev) => (prev ? { ...prev, business: res.business, stats: res.stats } : prev));
  }

  async function handleToggleBot() {
    if (!state) return;
    await handleSaveBusiness({ botActive: !state.business.botActive });
  }

  async function handleCreateRule(input: RuleInput) {
    await createAutoReplyRule(input);
    await loadState();
  }

  async function handleUpdateRule(id: string, patch: Partial<RuleInput>) {
    await updateAutoReplyRule(id, patch);
    await loadState();
  }

  async function handleDeleteRule(id: string) {
    await deleteAutoReplyRule(id);
    await loadState();
  }

  async function handleSimulate(message: string, sender: string): Promise<MessageLog> {
    const res = await simulateIncomingMessage(message, sender);
    setState((prev) => {
      if (!prev) return prev;
      const nextRules = res.ruleHitId
        ? prev.rules.map((r) => (r.id === res.ruleHitId ? { ...r, hitCount: r.hitCount + 1 } : r))
        : prev.rules;
      return {
        ...prev,
        rules: nextRules,
        logs: [res.log, ...prev.logs].slice(0, 200),
        stats: res.stats,
      };
    });
    return res.log;
  }

  async function handleClearLogs() {
    const res = await clearMessageLogs();
    setState((prev) => (prev ? { ...prev, logs: [], stats: res.stats } : prev));
  }

  function navigateTo(tab: NavTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  }

  const currentNav = NAV_ITEMS.find((item) => item.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F7F8F7] text-[#111815] flex">
      {/* Mobile sidebar backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col border-r border-[#E3E7E4] bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E3E7E4] px-6">
          <button
            type="button"
            onClick={() => navigateTo('overview')}
            className="font-display text-lg font-bold tracking-tight text-[#111815] whitespace-nowrap shrink-0 cursor-pointer"
          >
            WABot Studio
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation"
            className="rounded-md p-1.5 text-[#52605A] hover:bg-[#F7F8F7] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Primary">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#EBF4F0] text-[#0E6F4E]'
                    : 'text-[#52605A] hover:bg-[#F7F8F7] hover:text-[#111815]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-[#E3E7E4] px-6 py-4 text-xs text-[#52605A]">
          <p className="truncate font-medium text-[#111815]">
            {state?.business.name ?? 'Single Business'}
          </p>
          <p className="mt-0.5">WhatsApp Cloud API</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-6 border-b border-[#E3E7E4] bg-white px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="rounded-md p-2 text-[#52605A] hover:bg-[#F7F8F7] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm text-[#52605A]">
              <span className="hidden truncate sm:inline">Workspace</span>
              <span aria-hidden="true" className="hidden text-[#B8C2BD] sm:inline">/</span>
              <span className="truncate font-medium text-[#111815]">{currentNav.label}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigateTo(activeTab === 'simulator' ? 'rules' : 'simulator')}
            className="min-h-[38px] rounded-lg bg-[#111815] px-4 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#232F2A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {activeTab === 'simulator' ? 'Manage Rules' : 'Test Bot'}
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">
          {loading ? (
            <div className="space-y-6">
              <div className="h-8 w-56 animate-pulse rounded-lg bg-[#E3E7E4]" />
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-24 animate-pulse rounded-xl bg-[#E3E7E4]/70" />
                ))}
              </div>
              <div className="h-64 animate-pulse rounded-xl bg-[#E3E7E4]/60" />
            </div>
          ) : error || !state ? (
            <div className="rounded-xl border border-[#F2C6C6] bg-[#FEF2F2] p-6">
              <p className="text-sm font-medium text-[#991B1B]">
                {error || 'Unable to load workspace data.'}
              </p>
              <button
                type="button"
                onClick={() => void loadState()}
                className="mt-4 rounded-lg border border-[#E3E7E4] bg-white px-4 py-2 text-sm font-medium text-[#111815] hover:bg-[#F7F8F7] cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : activeTab === 'overview' ? (
            <OverviewView
              business={state.business}
              stats={state.stats}
              logs={state.logs}
              integration={state.integration}
              onToggleBot={handleToggleBot}
              onNavigate={navigateTo}
            />
          ) : activeTab === 'rules' ? (
            <RulesView
              rules={state.rules}
              onCreate={handleCreateRule}
              onUpdate={handleUpdateRule}
              onDelete={handleDeleteRule}
            />
          ) : activeTab === 'simulator' ? (
            <SimulatorView
              business={state.business}
              integration={state.integration}
              onSimulate={handleSimulate}
            />
          ) : activeTab === 'business' ? (
            <BusinessSettingsView
              business={state.business}
              integration={state.integration}
              onSave={handleSaveBusiness}
            />
          ) : activeTab === 'logs' ? (
            <LogsView logs={state.logs} onClearLogs={handleClearLogs} />
          ) : (
            <SetupGuideView integration={state.integration} />
          )}
        </main>
      </div>
    </div>
  );
}
