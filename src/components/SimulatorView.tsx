import { RotateCcw, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BusinessProfile, IntegrationStatus, MessageLog } from '../types.ts';

interface SimulatorViewProps {
  business: BusinessProfile;
  integration: IntegrationStatus;
  onSimulate: (message: string, sender: string) => Promise<MessageLog>;
}

interface ChatBubble {
  id: string;
  direction: 'in' | 'out';
  text: string;
  meta: string;
  timestamp: string;
  isError?: boolean;
}

const SAMPLE_PROMPTS = [
  'hi',
  'price kiyada?',
  'delivery kohomada?',
  'ඔබේ ලිපිනය කොහෙද?',
  'order ekak danna ona',
  'Do you accept bank transfer for outstation orders?',
];

function formatClock(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function SimulatorView({ business, integration, onSimulate }: SimulatorViewProps) {
  const [messages, setMessages] = useState<ChatBubble[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [lastLog, setLastLog] = useState<MessageLog | null>(null);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function sendText(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;

    const now = new Date().toISOString();
    setMessages((prev) => [
      ...prev,
      {
        id: `in-${Date.now()}`,
        direction: 'in',
        text: clean,
        meta: 'Customer',
        timestamp: now,
      },
    ]);
    setInput('');
    setError(null);
    setSending(true);

    try {
      const log = await onSimulate(clean, 'Test Customer');
      setLastLog(log);
      const matchLabel =
        log.matchedBy === 'rule'
          ? `Rule · ${log.matchedRuleName || 'Matched'}`
          : log.matchedBy === 'ai'
          ? 'Gemini AI reply'
          : log.matchedBy === 'away'
          ? 'Away message'
          : log.matchedBy === 'paused'
          ? 'Bot paused'
          : log.matchedBy === 'error'
          ? 'AI error fallback'
          : 'Default fallback';

      setMessages((prev) => [
        ...prev,
        {
          id: log.id,
          direction: 'out',
          text: log.replyText,
          meta: matchLabel,
          timestamp: log.timestamp,
          isError: log.matchedBy === 'error' || Boolean(log.errorMessage),
        },
      ]);
      if (log.errorMessage) {
        setError(log.errorMessage);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation failed.');
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendText(input);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#111815]">
          Live Simulator
        </h1>
        <p className="mt-1 text-sm text-[#52605A]">
          Test how your WhatsApp bot responds to Sinhala, Singlish, and English messages using the exact same server engine as your webhook.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left Inspector */}
        <section className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-[#E3E7E4] bg-white p-5 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[#111815]">Quick Test Prompts</h2>
              <p className="mt-0.5 text-xs text-[#52605A]">
                Click any message to send it through your bot engine
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {SAMPLE_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => void sendText(prompt)}
                  className="rounded-lg border border-[#E3E7E4] bg-[#F7F8F7] px-3.5 py-2.5 text-left text-sm text-[#111815] transition-colors hover:border-[#0E6F4E] hover:bg-[#EBF4F0] disabled:opacity-60 cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#E3E7E4] bg-white p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#111815]">Last Match Inspector</h2>
            {lastLog ? (
              <dl className="space-y-2 text-sm">
                <div className="flex items-center justify-between border-b border-[#E3E7E4] pb-2">
                  <dt className="text-[#52605A]">Matched By</dt>
                  <dd className="font-medium text-[#111815]">
                    {lastLog.matchedBy === 'rule'
                      ? `Rule · ${lastLog.matchedRuleName}`
                      : lastLog.matchedBy}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-b border-[#E3E7E4] pb-2">
                  <dt className="text-[#52605A]">Delivery Mode</dt>
                  <dd className="font-mono text-xs text-[#111815]">{lastLog.deliveryStatus}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-[#52605A]">AI Fallback</dt>
                  <dd className="text-[#111815]">
                    {business.aiFallbackEnabled
                      ? integration.geminiConfigured
                        ? 'Enabled'
                        : 'Missing server key'
                      : 'Disabled'}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-[#52605A]">
                Send a message on the right to inspect whether a keyword rule, away message, or Gemini AI generated the reply.
              </p>
            )}
            {error && (
              <p className="rounded-lg border border-[#F2C6C6] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
                {error}
              </p>
            )}
          </div>
        </section>

        {/* Right Chat Window */}
        <section className="flex h-[560px] flex-col overflow-hidden rounded-xl border border-[#E3E7E4] bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E3E7E4] bg-[#111815] px-5 py-3.5 text-white">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{business.name}</p>
              <p className="text-xs text-[#CBD5D0]">
                {business.botActive ? 'Automated reply simulator' : 'Bot currently paused'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setLastLog(null);
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear chat
            </button>
          </div>

          <div className="flex-1 overflow-y-auto bg-[#F0F2F0] px-5 py-5 space-y-3">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <p className="text-sm font-medium text-[#111815]">
                  Start a test conversation
                </p>
                <p className="mt-1 max-w-xs text-xs text-[#52605A]">
                  Type &ldquo;hi&rdquo;, &ldquo;price&rdquo;, &ldquo;delivery&rdquo;, or any natural Sinhala or English question below.
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.direction === 'in' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.direction === 'in'
                        ? 'bg-[#0E6F4E] text-white'
                        : msg.isError
                        ? 'border border-[#F2C6C6] bg-[#FEF2F2] text-[#7F1D1D]'
                        : 'border border-[#E3E7E4] bg-white text-[#111815]'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <p
                      className={`mt-1.5 text-[11px] tabular-nums ${
                        msg.direction === 'in' ? 'text-[#D4ECE3]' : 'text-[#52605A]'
                      }`}
                    >
                      {msg.meta} · {formatClock(msg.timestamp)}
                    </p>
                  </div>
                </div>
              ))
            )}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-[#E3E7E4] bg-white px-4 py-2.5 text-xs text-[#52605A]">
                  Generating reply...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#E3E7E4] bg-white px-4 py-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type a customer message (Sinhala / Singlish / English)..."
              className="min-w-0 flex-1 rounded-lg border border-[#E3E7E4] bg-[#F7F8F7] px-3.5 py-2.5 text-sm text-[#111815] placeholder:text-[#7A8781] focus:border-[#0E6F4E] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send test message"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#0E6F4E] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0B5A3F] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
