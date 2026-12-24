import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, MessageSquare, Phone, Send, AlertCircle } from 'lucide-react';
import { OPTENARY_BRAND, OPTENARY_SERVICES } from '../../data/optenaryData';

const SERVICE_OPTIONS = [
  ...OPTENARY_SERVICES.map((s) => s.title),
  'Consultation / Product Audit',
];

const BUDGET_RANGES = [
  'Under $1,500',
  '$1,500 – $4,000',
  '$4,000 – $10,000',
  '$10,000+',
  'Not decided yet',
];

interface ProjectInquiryFormProps {
  compact?: boolean;
}

export default function ProjectInquiryForm({ compact = false }: ProjectInquiryFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    company: '',
    service: 'Web Development',
    budget: '$1,500 – $4,000',
    details: '',
  });
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.details.trim()) {
      setStatus('error');
      setErrorMessage('Please enter your name, email, and brief project requirements.');
      return;
    }

    setStatus('submitting');
    setErrorMessage('');

    const BOT_TOKEN =
      import.meta.env.VITE_TELEGRAM_BOT_TOKEN ||
      '8967268981:AAGzFp8vjPl3CkWj6krl7ffBs3Pdydhy84A';
    const CHAT_ID = import.meta.env.VITE_TELEGRAM_CHAT_ID || '5704424192';

    const messageText = `🚀 *New Project Inquiry — Optenary Website*\n\n*Name:* ${formData.name}\n*Email:* ${formData.email}\n*Company:* ${formData.company || 'Not specified'}\n*Service:* ${formData.service}\n*Budget:* ${formData.budget}\n\n*Details:*\n${formData.details}`;

    try {
      const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          text: messageText,
          parse_mode: 'Markdown',
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to deliver inquiry');
      }

      setStatus('success');
      setFormData({
        name: '',
        email: '',
        company: '',
        service: 'Web Development',
        budget: '$1,500 – $4,000',
        details: '',
      });
    } catch {
      setStatus('error');
      setErrorMessage(
        `Could not submit right now. Please email us directly at ${OPTENARY_BRAND.email} or message on WhatsApp.`
      );
    }
  };

  if (status === 'success') {
    return (
      <div className="rounded-xl bg-[#FFFFFF] border border-[#7C3AED]/45 p-8 sm:p-10 text-center space-y-4 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-[#F5F1E9] border border-[#7C3AED]/40 flex items-center justify-center text-[#7C3AED] mx-auto">
          <CheckCircle2 size={24} />
        </div>
        <h3 className="font-display text-2xl font-bold text-[#20211F]">
          Inquiry Received
        </h3>
        <p className="text-sm text-[#66635E] max-w-md mx-auto leading-relaxed">
          Thank you for reaching out to Optenary. Our engineering team will review your requirements and respond within 24 hours.
        </p>
        <button
          type="button"
          onClick={() => setStatus('idle')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5F1E9] border border-[#D9D3C8] text-xs font-semibold text-[#20211F] hover:border-[#7C3AED] transition-colors"
        >
          Send Another Inquiry
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl bg-[#FFFFFF] border border-[#D9D3C8] shadow-[0_20px_50px_-28px_rgba(32,33,31,0.16)] ${
        compact ? 'p-6 sm:p-8' : 'p-6 sm:p-10'
      } space-y-5`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66635E]">
            Your Name *
          </span>
          <input
            type="text"
            required
            value={formData.name}
            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="e.g. Rohan Mehta"
            className="w-full px-4 py-3 rounded-lg bg-[#F5F1E9]/70 border border-[#D9D3C8] text-sm text-[#20211F] placeholder:text-[#66635E]/60 focus:outline-none focus:border-[#7C3AED] transition-colors"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66635E]">
            Work Email *
          </span>
          <input
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
            placeholder="you@company.com"
            className="w-full px-4 py-3 rounded-lg bg-[#F5F1E9]/70 border border-[#D9D3C8] text-sm text-[#20211F] placeholder:text-[#66635E]/60 focus:outline-none focus:border-[#7C3AED] transition-colors"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="block space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66635E]">
            Company / Organization
          </span>
          <input
            type="text"
            value={formData.company}
            onChange={(e) => setFormData((prev) => ({ ...prev, company: e.target.value }))}
            placeholder="Optional"
            className="w-full px-4 py-3 rounded-lg bg-[#F5F1E9]/70 border border-[#D9D3C8] text-sm text-[#20211F] placeholder:text-[#66635E]/60 focus:outline-none focus:border-[#7C3AED] transition-colors"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66635E]">
            Service Needed
          </span>
          <select
            value={formData.service}
            onChange={(e) => setFormData((prev) => ({ ...prev, service: e.target.value }))}
            className="w-full px-4 py-3 rounded-lg bg-[#F5F1E9]/70 border border-[#D9D3C8] text-sm text-[#20211F] focus:outline-none focus:border-[#7C3AED] transition-colors"
          >
            {SERVICE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="space-y-2">
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#66635E]">
          Estimated Scope / Budget
        </span>
        <div className="flex flex-wrap gap-2">
          {BUDGET_RANGES.map((range) => {
            const selected = formData.budget === range;
            return (
              <button
                key={range}
                type="button"
                onClick={() => setFormData((prev) => ({ ...prev, budget: range }))}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-all ${
                  selected
                    ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                    : 'bg-[#F5F1E9]/70 border-[#D9D3C8] text-[#66635E] hover:border-[#20211F]'
                }`}
              >
                {range}
              </button>
            );
          })}
        </div>
      </div>

      <label className="block space-y-1.5">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#66635E]">
          Project Overview *
        </span>
        <textarea
          rows={compact ? 3 : 4}
          required
          value={formData.details}
          onChange={(e) => setFormData((prev) => ({ ...prev, details: e.target.value }))}
          placeholder="Describe what you are building, target timeline, or technical goals..."
          className="w-full px-4 py-3 rounded-lg bg-[#F5F1E9]/70 border border-[#D9D3C8] text-sm text-[#20211F] placeholder:text-[#66635E]/60 focus:outline-none focus:border-[#7C3AED] transition-colors resize-y"
        />
      </label>

      {status === 'error' && errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
        >
          <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-500" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <button
          type="submit"
          disabled={status === 'submitting'}
          className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-sm font-semibold transition-all disabled:opacity-60"
        >
          <Send size={15} />
          <span>{status === 'submitting' ? 'Sending...' : 'Start a Project'}</span>
        </button>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#66635E]">
          <a
            href={OPTENARY_BRAND.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[#7C3AED] transition-colors"
          >
            <MessageSquare size={14} className="text-[#7C3AED]" />
            <span>WhatsApp</span>
          </a>
          <a
            href={`mailto:${OPTENARY_BRAND.email}`}
            className="inline-flex items-center gap-1.5 hover:text-[#7C3AED] transition-colors"
          >
            <Mail size={14} className="text-[#7C3AED]" />
            <span>{OPTENARY_BRAND.email}</span>
          </a>
          <a
            href="tel:+919316688014"
            className="inline-flex items-center gap-1.5 hover:text-[#7C3AED] transition-colors"
          >
            <Phone size={14} className="text-[#7C3AED]" />
            <span>{OPTENARY_BRAND.phone}</span>
          </a>
        </div>
      </div>
    </form>
  );
}
