import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { BusinessProfile, IntegrationStatus, ReplyLanguage } from '../types.ts';

interface BusinessSettingsViewProps {
  business: BusinessProfile;
  integration: IntegrationStatus;
  onSave: (patch: Partial<BusinessProfile>) => Promise<void>;
}

export function BusinessSettingsView({
  business,
  integration,
  onSave,
}: BusinessSettingsViewProps) {
  const [name, setName] = useState(business.name);
  const [category, setCategory] = useState(business.category);
  const [language, setLanguage] = useState<ReplyLanguage>(business.language);
  const [botActive, setBotActive] = useState(business.botActive);
  const [businessHoursEnabled, setBusinessHoursEnabled] = useState(business.businessHoursEnabled);
  const [businessHoursOpen, setBusinessHoursOpen] = useState(business.businessHoursOpen);
  const [businessHoursClose, setBusinessHoursClose] = useState(business.businessHoursClose);
  const [greetingMessage, setGreetingMessage] = useState(business.greetingMessage);
  const [awayMessage, setAwayMessage] = useState(business.awayMessage);
  const [fallbackMessage, setFallbackMessage] = useState(business.fallbackMessage);
  const [aiFallbackEnabled, setAiFallbackEnabled] = useState(business.aiFallbackEnabled);
  const [aiInstructions, setAiInstructions] = useState(business.aiInstructions);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(business.name);
    setCategory(business.category);
    setLanguage(business.language);
    setBotActive(business.botActive);
    setBusinessHoursEnabled(business.businessHoursEnabled);
    setBusinessHoursOpen(business.businessHoursOpen);
    setBusinessHoursClose(business.businessHoursClose);
    setGreetingMessage(business.greetingMessage);
    setAwayMessage(business.awayMessage);
    setFallbackMessage(business.fallbackMessage);
    setAiFallbackEnabled(business.aiFallbackEnabled);
    setAiInstructions(business.aiInstructions);
  }, [business]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError('Business name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      await onSave({
        name: name.trim(),
        category: category.trim(),
        language,
        botActive,
        businessHoursEnabled,
        businessHoursOpen,
        businessHoursClose,
        greetingMessage,
        awayMessage,
        fallbackMessage,
        aiFallbackEnabled,
        aiInstructions,
      });
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2400);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111815]">
            Business Profile &amp; AI
          </h1>
          <p className="mt-1 text-sm text-[#52605A]">
            Configure your single-business identity, greeting/away templates, and smart AI fallback knowledge.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0E6F4E] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0B5A3F] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {savedNotice ? (
            <>
              <Check className="h-4 w-4" />
              Saved
            </>
          ) : saving ? (
            'Saving...'
          ) : (
            'Save Settings'
          )}
        </button>
      </div>

      {error && (
        <p className="rounded-lg border border-[#F2C6C6] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
          {error}
        </p>
      )}

      {/* Profile section */}
      <section className="rounded-xl border border-[#E3E7E4] bg-white p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#111815]">Business Details</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#111815]">Business Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#111815]">Business Category</label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#111815]">
              Default AI Reply Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as ReplyLanguage)}
              className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
            >
              <option value="auto">Auto-detect (match customer)</option>
              <option value="sinhala">Sinhala (සිංහල)</option>
              <option value="singlish">Singlish</option>
              <option value="english">English</option>
            </select>
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2.5 text-sm font-medium text-[#111815] cursor-pointer">
              <input
                type="checkbox"
                checked={botActive}
                onChange={(e) => setBotActive(e.target.checked)}
                className="h-4 w-4 accent-[#0E6F4E]"
              />
              Auto-reply bot active
            </label>
          </div>
        </div>
      </section>

      {/* Automated messages & hours */}
      <section className="rounded-xl border border-[#E3E7E4] bg-white p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#111815]">Standard Messages &amp; Hours</h2>

        <div>
          <label className="block text-xs font-medium text-[#111815]">Greeting Message</label>
          <textarea
            rows={4}
            value={greetingMessage}
            onChange={(e) => setGreetingMessage(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
          />
        </div>

        <div className="space-y-3 border-t border-[#E3E7E4] pt-4">
          <label className="flex items-center gap-2.5 text-sm font-medium text-[#111815] cursor-pointer">
            <input
              type="checkbox"
              checked={businessHoursEnabled}
              onChange={(e) => setBusinessHoursEnabled(e.target.checked)}
              className="h-4 w-4 accent-[#0E6F4E]"
            />
            Send Away Message outside opening hours ({business.timezone})
          </label>

          {businessHoursEnabled && (
            <div className="grid grid-cols-2 gap-4 max-w-xs">
              <div>
                <label className="block text-xs text-[#52605A]">Opens</label>
                <input
                  type="time"
                  value={businessHoursOpen}
                  onChange={(e) => setBusinessHoursOpen(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 font-mono text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#52605A]">Closes</label>
                <input
                  type="time"
                  value={businessHoursClose}
                  onChange={(e) => setBusinessHoursClose(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 font-mono text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#111815]">Away Message</label>
            <textarea
              rows={2}
              value={awayMessage}
              onChange={(e) => setAwayMessage(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#111815]">
            Default Fallback Message (used when no keyword matches and AI is off)
          </label>
          <textarea
            rows={2}
            value={fallbackMessage}
            onChange={(e) => setFallbackMessage(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
          />
        </div>
      </section>

      {/* AI Fallback section */}
      <section className="rounded-xl border border-[#E3E7E4] bg-white p-6 space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#111815]">Smart AI Fallback</h2>
            <p className="text-xs text-[#52605A]">
              When no keyword rule matches, answer customer questions naturally using your business knowledge below.
            </p>
          </div>
          <span className="text-xs font-medium text-[#52605A]">
            {integration.geminiConfigured ? 'Server AI ready' : 'Server AI key missing'}
          </span>
        </div>

        <label className="flex items-center gap-2.5 text-sm font-medium text-[#111815] cursor-pointer">
          <input
            type="checkbox"
            checked={aiFallbackEnabled}
            onChange={(e) => setAiFallbackEnabled(e.target.checked)}
            className="h-4 w-4 accent-[#0E6F4E]"
          />
          Enable smart AI fallback replies
        </label>

        <div>
          <label className="block text-xs font-medium text-[#111815]">
            Business Knowledge &amp; Reply Guidelines
          </label>
          <textarea
            rows={5}
            value={aiInstructions}
            onChange={(e) => setAiInstructions(e.target.value)}
            placeholder="Describe your products, delivery fees, payment methods, return policy, and tone..."
            className="mt-1.5 w-full rounded-lg border border-[#E3E7E4] bg-white px-3 py-2 text-sm leading-relaxed text-[#111815] focus:border-[#0E6F4E] focus:outline-none"
          />
        </div>
      </section>
    </form>
  );
}
