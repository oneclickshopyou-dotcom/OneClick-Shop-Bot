import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import type { IntegrationStatus } from '../types.ts';

interface SetupGuideViewProps {
  integration: IntegrationStatus;
}

const STEPS = [
  {
    number: '01',
    title: 'Meta Developer Account සහ Business App එක හදාගන්න',
    body: 'developers.facebook.com වෙත ගොස් Facebook ගිණුමෙන් log වෙන්න. ඉන්පසු "My Apps → Create App" ක්ලික් කර Business type එක තෝරා අලුත් App එකක් සාදාගන්න.',
  },
  {
    number: '02',
    title: 'WhatsApp Product එක Add කරලා Test Number එක ගන්න',
    body: 'App Dashboard එකේ "WhatsApp → Set up" ක්ලික් කරන්න. එතැනින් ඔබට නොමිලේ Test Phone Number එකක්, Temporary Access Token එකක්, සහ Phone Number ID එකක් ලැබේ.',
  },
  {
    number: '03',
    title: 'Settings → Secrets වල Keys සටහන් කරන්න',
    body: 'පහත වගුවේ පෙන්වන WHATSAPP_VERIFY_TOKEN, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID (සහ කැමති නම් WHATSAPP_APP_SECRET) යන variables Server Secrets වලට ඇතුළත් කරන්න. ඒවා කිසිවිටෙකත් frontend code එකට දාන්න එපා.',
  },
  {
    number: '04',
    title: 'Webhook URL එක Meta Dashboard එකට සම්බන්ධ කරන්න',
    body: 'Meta App Dashboard → WhatsApp → Configuration → Edit වෙත ගොස් පහත තියෙන Callback URL එකත්, ඔබ Secrets වල දැමූ WHATSAPP_VERIFY_TOKEN එකත් paste කර "Verify and Save" කරන්න. ඉන්පසු Webhook fields වලින් "messages" එක Subscribe කරන්න.',
  },
  {
    number: '05',
    title: 'Simulator එකෙන් සහ Real Phone එකෙන් Test කරන්න',
    body: 'මුලින්ම මේ App එකේ "Live Simulator" එකෙන් සිංහල, Singlish, සහ English මැසේජ් යවා reply නිවැරදිද බලන්න. ඉන්පසු ඔබේ Test Number එකට WhatsApp පණිවිඩයක් යවා auto-reply එනවාද තහවුරු කරන්න.',
  },
  {
    number: '06',
    title: 'Live Business Number සහ Permanent Token එකට මාරු වෙන්න',
    body: 'ඔබේ සැබෑ Business Phone Number එක Meta Business Manager එකේ add කරන්න. Temporary token එක පැය 24 කින් expire වන නිසා, System User කෙනෙක් හදා Permanent Access Token එකක් generate කර Secrets වල update කරන්න.',
  },
];

const ROADMAP = [
  {
    phase: 'Phase 1 · දැන් තියෙන තත්ත්වය',
    title: 'තනි ව්‍යාපාරයක් (Single Business) සඳහා',
    items: [
      'එක් ව්‍යාපාරයකට ගැළපෙන keyword auto-reply rules (සිංහල, Singlish, English)',
      'Greeting, Away message (business hours), සහ Smart AI fallback',
      'Official Meta WhatsApp Cloud API webhook + Live Simulator',
    ],
  },
  {
    phase: 'Phase 2 · ව්‍යාපාරයක් ලෙස වර්ධනය කරන විට',
    title: 'ව්‍යාපාර කිහිපයකට (Multi-Business SaaS) විකුණන්න',
    items: [
      'JSON store එක වෙනුවට Firebase Firestore හෝ PostgreSQL database එකකට මාරු වෙන්න (දැනටමත් සෑම record එකකම businessId field එක සකසා ඇත)',
      'එක් එක් customer ව්‍යාපාරයට Login/Account හදන්න සහ ඔවුන්ගේ WhatsApp Phone Number ID එක වෙන වෙනම සම්බන්ධ කරන්න',
      'Order collection, product catalog, human handoff inbox, සහ monthly subscription packages එකතු කරන්න',
    ],
  },
];

export function SetupGuideView({ integration }: SetupGuideViewProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(integration.webhookUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable.
    }
  }

  const envRows = [
    {
      name: 'WHATSAPP_VERIFY_TOKEN',
      purpose: 'Meta Webhook verify කරගන්න ඔබ තෝරන secret වචනයක්',
      configured: integration.webhookVerifyTokenConfigured,
      required: true,
    },
    {
      name: 'WHATSAPP_ACCESS_TOKEN',
      purpose: 'WhatsApp API හරහා reply යැවීමට Meta System User Token එක',
      configured: integration.accessTokenConfigured,
      required: true,
    },
    {
      name: 'WHATSAPP_PHONE_NUMBER_ID',
      purpose: 'Meta WhatsApp Dashboard එකේ ඇති Phone Number ID එක',
      configured: integration.phoneNumberIdConfigured,
      required: true,
    },
    {
      name: 'WHATSAPP_APP_SECRET',
      purpose: 'Incoming webhooks සත්‍ය ලෙසම Meta වෙතින්ද කියා signature verify කිරීමට',
      configured: integration.appSecretConfigured,
      required: false,
    },
    {
      name: 'GEMINI_API_KEY',
      purpose: 'Keyword match නොවන ප්‍රශ්නවලට Smart AI පිළිතුරු ලබා දීමට',
      configured: integration.geminiConfigured,
      required: false,
    },
  ];

  return (
    <div className="max-w-4xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#111815]">
          Setup Guide (සිංහල පියවරෙන් පියවර)
        </h1>
        <p className="mt-1 text-sm text-[#52605A]">
          Official Meta WhatsApp Cloud API හරහා ආරක්ෂිතව ඔබේ ව්‍යාපාරයේ WhatsApp bot සම්බන්ධ කරන සම්පූර්ණ ක්‍රමය.
        </p>
      </div>

      {/* Webhook Callback URL */}
      <section className="rounded-xl border border-[#E3E7E4] bg-white p-6 space-y-3">
        <h2 className="text-base font-semibold text-[#111815]">ඔබේ Webhook Callback URL එක</h2>
        <p className="text-sm text-[#52605A]">
          මෙම URL එක Meta App Dashboard → WhatsApp → Configuration වෙත copy කර paste කරන්න.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <code className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-[#E3E7E4] bg-[#F7F8F7] px-3.5 py-2.5 font-mono text-xs text-[#111815]">
            {integration.webhookUrl}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#0E6F4E] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0B5A3F] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy URL'}
          </button>
        </div>
      </section>

      {/* Server Environment Variable Checklist (read-only status) */}
      <section className="overflow-hidden rounded-xl border border-[#E3E7E4] bg-white">
        <div className="border-b border-[#E3E7E4] px-6 py-4">
          <h2 className="text-base font-semibold text-[#111815]">Server Secrets තත්ත්වය</h2>
          <p className="mt-0.5 text-xs text-[#52605A]">
            මෙම keys Settings → Secrets හරහා server එකේ පමණක් ආරක්ෂිතව සකසන්න.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E3E7E4] text-xs font-medium text-[#52605A]">
                <th className="px-6 py-3 font-medium">Variable Name</th>
                <th className="px-6 py-3 font-medium">ප්‍රයෝජනය</th>
                <th className="px-6 py-3 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E7E4]">
              {envRows.map((row) => (
                <tr key={row.name}>
                  <td className="px-6 py-3.5 whitespace-nowrap font-mono text-xs text-[#111815]">
                    {row.name}
                  </td>
                  <td className="px-6 py-3.5 text-xs text-[#52605A]">
                    {row.purpose}
                    {!row.required && ' (Optional)'}
                  </td>
                  <td className="px-6 py-3.5 whitespace-nowrap text-right text-xs font-medium">
                    <span className={row.configured ? 'text-[#0E6F4E]' : 'text-[#9A5B13]'}>
                      {row.configured ? 'Configured' : 'Not set'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Step-by-step Sinhala instructions */}
      <section className="rounded-xl border border-[#E3E7E4] bg-white p-6 space-y-6">
        <h2 className="text-base font-semibold text-[#111815]">
          පියවර 6 න් Bot Live කරගන්නා හැටි
        </h2>
        <ol className="divide-y divide-[#E3E7E4]">
          {STEPS.map((step) => (
            <li key={step.number} className="flex gap-4 py-4 first:pt-0 last:pb-0">
              <span className="mt-0.5 font-mono text-sm font-semibold text-[#0E6F4E] shrink-0">
                {step.number}
              </span>
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#111815]">{step.title}</h3>
                <p className="text-sm leading-relaxed text-[#52605A]">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Scaling Roadmap */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {ROADMAP.map((card) => (
          <div key={card.phase} className="rounded-xl border border-[#E3E7E4] bg-white p-6 space-y-3">
            <p className="text-xs font-medium text-[#0E6F4E]">{card.phase}</p>
            <h3 className="text-base font-semibold text-[#111815]">{card.title}</h3>
            <ul className="space-y-2 text-sm leading-relaxed text-[#52605A]">
              {card.items.map((item) => (
                <li key={item} className="flex gap-2">
                  <span aria-hidden="true" className="text-[#0E6F4E]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </div>
  );
}
