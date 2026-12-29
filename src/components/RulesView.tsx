import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { AutoReplyRule, MatchType } from '../types.ts';
import type { RuleInput } from '../lib/api.ts';

interface RulesViewProps {
  rules: AutoReplyRule[];
  onCreate: (input: RuleInput) => Promise<void>;
  onUpdate: (id: string, patch: Partial<RuleInput>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

type FilterMode = 'all' | 'enabled' | 'paused';

const MATCH_LABELS: Record<MatchType, string> = {
  contains: 'Contains',
  exact: 'Exact match',
  startsWith: 'Starts with',
};

export function RulesView({ rules, onCreate, onUpdate, onDelete }: RulesViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AutoReplyRule | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [matchType, setMatchType] = useState<MatchType>('contains');
  const [priority, setPriority] = useState(10);
  const [replyText, setReplyText] = useState('');
  const [enabled, setEnabled] = useState(true);

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((rule) => {
      if (filter === 'enabled' && !rule.enabled) return false;
      if (filter === 'paused' && rule.enabled) return false;
      if (!q) return true;
      return (
        rule.name.toLowerCase().includes(q) ||
        rule.replyText.toLowerCase().includes(q) ||
        rule.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [rules, search, filter]);

  function openCreate() {
    setEditingRule(null);
    setName('');
    setKeywordsText('');
    setMatchType('contains');
    setPriority(rules.length + 1);
    setReplyText('');
    setEnabled(true);
    setError(null);
    setModalOpen(true);
  }

  function openEdit(rule: AutoReplyRule) {
    setEditingRule(rule);
    setName(rule.name);
    setKeywordsText(rule.keywords.join(', '));
    setMatchType(rule.matchType);
    setPriority(rule.priority);
    setReplyText(rule.replyText);
    setEnabled(rule.enabled);
    setError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const keywords = keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    if (!name.trim() || keywords.length === 0 || !replyText.trim()) {
      setError('Rule name, at least one keyword, and reply text are required.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const payload: RuleInput = {
        name: name.trim(),
        keywords,
        matchType,
        priority: Number(priority) || 10,
        replyText: replyText.trim(),
        enabled,
      };
      if (editingRule) {
        await onUpdate(editingRule.id, payload);
      } else {
        await onCreate(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save rule.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(rule: AutoReplyRule) {
    await onUpdate(rule.id, { enabled: !rule.enabled });
  }

  async function handleDelete(rule: AutoReplyRule) {
    await onDelete(rule.id);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111815]">
            Auto-Reply Rules
          </h1>
          <p className="mt-1 text-sm text-[#52605A]">
            Rules are checked in priority order before falling back to AI. Supports Sinhala, Singlish, and English keywords.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0E6F4E] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0B5A3F] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Rule
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52605A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search rule name or keyword..."
            className="w-full rounded-lg border border-[#E3E7E4] bg-white py-2 pl-9 pr-3 text-sm text-[#111815] placeholder:text-[#7A8781] focus:border-[#0E6F4E] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 self-start rounded-lg bg-[#ECEFED] p-1">
          {(['all', 'enabled', 'paused'] as FilterMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilter(mode)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === mode
                  ? 'bg-white text-[#111815] shadow-xs'
                  : 'text-[#52605A] hover:text-[#111815]'
              }`}
            >
              {mode === 'all' ? 'All rules' : mode === 'enabled' ? 'Active' : 'Paused'}
            </button>
          ))}
        </div>
      </div>

      {/* Rules table */}
      <div className="overflow-hidden rounded-xl border border-[#E3E7E4] bg-white">
        {filteredRules.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-sm font-medium text-[#111815]">No matching rules</p>
            <p className="mt-1 text-sm text-[#52605A]">
              Create a new keyword rule or adjust your search filter.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#E3E7E4] bg-white px-4 py-2 text-sm font-medium text-[#111815] hover:bg-[#F7F8F7] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create First Rule
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3E7E4] text-xs font-medium text-[#52605A]">
                  <th className="px-5 py-3 font-medium">Priority</th>
                  <th className="px-5 py-3 font-medium">Rule &amp; Keywords</th>
                  <th className="px-5 py-3 font-medium">Reply Preview</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Hits</th>
                  <th className="px-5 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7E4]">
                {filteredRules.map((rule) => (
                  <tr key={rule.id} className="align-top hover:bg-[#F7F8F7]/70">
                    <td className="px-5 py-4 font-mono text-xs text-[#52605A] tabular-nums">
                      #{rule.priority}
                    </td>
                    <td className="px-5 py-4 max-w-[260px]">
                      <p className="font-medium text-[#111815]">{rule.name}</p>
                      <p className="mt-1 text-xs text-[#52605A]">
                        {MATCH_LABELS[rule.matchType]} · {rule.keywords.join(', ')}
                      </p>
                    </td>
                    <td className="px-5 py-4 max-w-[300px]">
                      <p className="line-clamp-2 text-xs leading-relaxed text-[#52605A]">
                        {rule.replyText}
                      </p>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggle(rule)}
                        className="text-xs font-medium text-[#111815] hover:text-[#0E6F4E] cursor-pointer"
                      >
                        {rule.enabled ? 'Active · Pause' : 'Paused · Enable'}
                      </button>
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-xs text-[#111815] tabular-nums">
                      {rule.hitCount}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(rule)}
                          aria-label={`Edit ${rule.name}`}
                          className="rounded-md p-2 text-[#52605A] hover:bg-[#ECEFED] hover:text-[#111815] cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rule)}
                          aria-label={`Delete ${rule.name}`}
                          className="rounded-md p-2 text-[#52605A] hover:bg-[#FCEAEA] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Rule Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rule-modal-title"
        >
          <div className="w-full max-w-lg rounded-xl border border-[#E3E7E4] bg-white shadow-lg">
            <div className="flex items-center justify-between border-b border-[#E3E7E4] px-6 py-4">
              <h2 id="rule-modal-title" className="text-base font-semibold text-[#111815]">
                {editingRule ? 'Edit Auto-Reply Rule' : 'New Auto-Reply Rule'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close dialog"
                className="rounded-md p-1.5 text-[#52605A] hover:bg-[#F1F4F2] hover:text-[#111815] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
              {error && (
                <p className="rounded-lg border border-[#F2C6C6] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                  {error}
                </p>
              )}

              <div>
                <label className="block text-xs font-medium text-[#111815]">Rule Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Delivery Charges"
                  className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111815]">
                  Keywords (comma separated)
                </label>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="price, mila, කීයද, ganan"
                  className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#111815]">Match Type</label>
                  <select
                    value={matchType}
                    onChange={(e) => setMatchType(e.target.value as MatchType)}
                    className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
                  >
                    <option value="contains">Contains keyword</option>
                    <option value="exact">Exact message</option>
                    <option value="startsWith">Starts with</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#111815]">
                    Priority (1 = highest)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    value={priority}
                    onChange={(e) => setPriority(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 font-mono text-sm text-[#111815] tabular-nums focus:border-[#0E6F4E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#111815]">Reply Message</label>
                <textarea
                  rows={5}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Enter the exact WhatsApp reply (Sinhala, Singlish, or English)..."
                  className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-[#111815] cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled}
                  onChange={(e) => setEnabled(e.target.checked)}
                  className="h-4 w-4 accent-[#0E6F4E]"
                />
                Rule is active immediately
              </label>

              <div className="flex items-center justify-end gap-3 border-t border-[#E3E7E4] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] rounded-lg border border-[#E3E7E4] bg-white px-4 py-2 text-sm font-medium text-[#111815] hover:bg-[#F7F8F7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[40px] rounded-lg bg-[#0E6F4E] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B5A3F] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Saving...' : editingRule ? 'Save Changes' : 'Create Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
