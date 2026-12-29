import { Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { MessageLog } from '../types.ts';

interface LogsViewProps {
  logs: MessageLog[];
  onClearLogs: () => Promise<void>;
}

type SourceFilter = 'all' | 'whatsapp' | 'simulator';

function formatTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function LogsView({ logs, onClearLogs }: LogsViewProps) {
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [clearing, setClearing] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (sourceFilter !== 'all' && log.source !== sourceFilter) return false;
      if (!q) return true;
      return (
        log.sender.toLowerCase().includes(q) ||
        log.incomingText.toLowerCase().includes(q) ||
        log.replyText.toLowerCase().includes(q) ||
        (log.matchedRuleName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [logs, search, sourceFilter]);

  async function handleClear() {
    setClearing(true);
    try {
      await onClearLogs();
    } finally {
      setClearing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#111815]">
            Message Logs
          </h1>
          <p className="mt-1 text-sm text-[#52605A]">
            Inspect incoming messages from WhatsApp and Simulator tests alongside how the bot replied.
          </p>
        </div>

        <button
          type="button"
          onClick={handleClear}
          disabled={clearing || logs.length === 0}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#E3E7E4] bg-white px-4 py-2 text-sm font-medium text-[#111815] transition-colors hover:bg-[#FCEAEA] hover:text-[#991B1B] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trash2 className="h-4 w-4" />
          Clear Logs
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52605A]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer or message text..."
            className="w-full rounded-lg border border-[#E3E7E4] bg-white py-2 pl-9 pr-3 text-sm text-[#111815] placeholder:text-[#7A8781] focus:border-[#0E6F4E] focus:outline-none"
          />
        </div>

        <div className="inline-flex items-center gap-1 self-start rounded-lg bg-[#ECEFED] p-1">
          {(['all', 'whatsapp', 'simulator'] as SourceFilter[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSourceFilter(mode)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sourceFilter === mode
                  ? 'bg-white text-[#111815] shadow-xs'
                  : 'text-[#52605A] hover:text-[#111815]'
              }`}
            >
              {mode === 'all' ? 'All sources' : mode === 'whatsapp' ? 'WhatsApp' : 'Simulator'}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-[#E3E7E4] bg-white">
        {filtered.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <p className="text-sm font-medium text-[#111815]">No logs found</p>
            <p className="mt-1 text-sm text-[#52605A]">
              Try clearing your filter or send a test message in the Simulator.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E3E7E4] text-xs font-medium text-[#52605A]">
                  <th className="px-5 py-3 font-medium">Time</th>
                  <th className="px-5 py-3 font-medium">Sender</th>
                  <th className="px-5 py-3 font-medium">Incoming</th>
                  <th className="px-5 py-3 font-medium">Bot Reply</th>
                  <th className="px-5 py-3 font-medium">Handler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E3E7E4]">
                {filtered.map((log) => (
                  <tr key={log.id} className="align-top hover:bg-[#F7F8F7]/70">
                    <td className="px-5 py-3.5 whitespace-nowrap font-mono text-xs text-[#52605A] tabular-nums">
                      {formatTimestamp(log.timestamp)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <p className="font-medium text-[#111815]">{log.sender}</p>
                      <p className="text-xs text-[#52605A]">
                        {log.source === 'whatsapp' ? 'WhatsApp' : 'Simulator'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 max-w-[220px] text-[#111815]">
                      {log.incomingText}
                    </td>
                    <td className="px-5 py-3.5 max-w-[300px] text-xs leading-relaxed text-[#52605A] whitespace-pre-wrap">
                      {log.replyText || '—'}
                      {log.errorMessage && (
                        <p className="mt-1 text-[#991B1B]">{log.errorMessage}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-xs text-[#52605A]">
                      {log.matchedBy === 'rule'
                        ? `Rule · ${log.matchedRuleName || ''}`
                        : log.matchedBy}
                      <span aria-hidden="true" className="mx-1.5 text-[#B8C2BD]">·</span>
                      {log.deliveryStatus}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
