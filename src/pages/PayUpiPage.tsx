import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Check, Copy, ExternalLink, QrCode, ShieldCheck, Smartphone } from 'lucide-react';
import SEO from '../components/SEO';
import { OptenaryLogo } from '../components/optenary/SectionPrimitives';

export default function PayUpiPage() {
  const [params] = useSearchParams();
  const [copied, setCopied] = useState(false);
  const [attemptedAutoOpen, setAttemptedAutoOpen] = useState(false);

  const upiId = (params.get('pa') || 'aaryan.b.rathod99-1@okicici').trim();
  const payeeName = (params.get('pn') || 'Aryan Rathod').trim();
  const amountRaw = (params.get('am') || '').trim();
  const amountNum = Number(amountRaw);
  const hasValidAmount = Number.isFinite(amountNum) && amountNum > 0;
  const note = (params.get('tn') || 'Optenary Maintenance Payment').trim();
  const clientName = (params.get('client') || '').trim();

  const query = useMemo(() => {
    const qp = new URLSearchParams();
    qp.set('pa', upiId);
    qp.set('pn', payeeName);
    if (hasValidAmount) qp.set('am', amountNum.toFixed(2));
    qp.set('cu', 'INR');
    if (note) qp.set('tn', note);
    return qp.toString();
  }, [upiId, payeeName, hasValidAmount, amountNum, note]);

  const upiUrl = `upi://pay?${query}`;
  const gpayUrl = `tez://upi/pay?${query}`;
  const phonePeUrl = `phonepe://pay?${query}`;
  const paytmUrl = `paytmmp://pay?${query}`;

  useEffect(() => {
    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    if (isMobile && !attemptedAutoOpen) {
      setAttemptedAutoOpen(true);
      const timer = window.setTimeout(() => {
        window.location.href = upiUrl;
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [upiUrl, attemptedAutoOpen]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="min-h-screen bg-[#080810] text-white flex flex-col justify-between selection:bg-[#8B5CF6] selection:text-white">
      <SEO
        title="Direct UPI Payment | Optenary Billing"
        description="Pay your Optenary maintenance or invoice directly using any UPI app."
        canonicalPath="/pay-upi"
      />

      <header className="p-5 flex items-center justify-between border-b border-white/[0.06]">
        <Link to="/" className="inline-flex items-center">
          <OptenaryLogo size="sm" tone="light" />
        </Link>
        <Link
          to="/portal"
          className="text-xs font-mono text-white/60 hover:text-white transition-colors"
        >
          Client Portal →
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 my-4">
        <div className="w-full max-w-md rounded-2xl bg-[#110F1C] border border-white/[0.1] p-6 sm:p-7 space-y-5 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 text-[#C4B5FD] text-[10px] font-mono uppercase tracking-wider">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Direct UPI Payment</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              {clientName ? `Pay for ${clientName}` : 'Pay Optenary via UPI'}
            </h1>
            <p className="text-xs text-white/55">{note}</p>
          </div>

          {hasValidAmount && (
            <div className="p-4 rounded-xl bg-black/35 border border-[#8B5CF6]/30 flex items-center justify-between">
              <span className="text-xs font-mono uppercase text-white/55">Amount Due</span>
              <span className="text-2xl font-extrabold text-[#C4B5FD]">
                ₹{amountNum.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          )}

          {/* Primary 1-Tap UPI Open Button */}
          <a
            href={upiUrl}
            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] hover:brightness-110 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(139,92,246,0.35)] transition-all"
          >
            <Smartphone className="w-4 h-4" />
            <span>
              {hasValidAmount
                ? `Pay ₹${amountNum.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} in UPI App`
                : 'Open UPI App to Pay'}
            </span>
          </a>

          {/* App-specific shortcuts */}
          <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold">
            <a
              href={gpayUrl}
              className="py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-center text-white/90"
            >
              Google Pay
            </a>
            <a
              href={phonePeUrl}
              className="py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-center text-white/90"
            >
              PhonePe
            </a>
            <a
              href={paytmUrl}
              className="py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-center text-white/90"
            >
              Paytm
            </a>
          </div>

          {/* QR Code Fallback */}
          <div className="bg-white rounded-2xl p-4 flex flex-col items-center space-y-2.5">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#6D28D9] font-bold">
              <QrCode className="w-3.5 h-3.5" />
              <span>Or Scan QR Code</span>
            </div>
            <img
              src="/aryan-qr.jpeg"
              alt={`UPI QR Code for ${payeeName}`}
              className="w-52 max-w-full rounded-xl object-contain"
            />
            <div className="text-xs font-bold text-[#151320]">{payeeName}</div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-[#4B4760]">{upiId}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="px-2 py-1 rounded-md bg-[#F4F2FA] hover:bg-[#EAE6F6] text-[#6D28D9] text-[10px] font-bold flex items-center gap-1"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-white/[0.07] text-center space-y-2">
            <p className="text-[11px] text-white/45 leading-relaxed">
              After paying, open the Client Portal to share your UTR number and download your official receipt.
            </p>
            <Link
              to="/portal"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C4B5FD] hover:underline"
            >
              <span>Open Optenary Client Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </main>

      <footer className="p-5 text-center text-[11px] text-white/30 font-mono border-t border-white/[0.04]">
        Optenary Billing · billing@optenary.in
      </footer>
    </div>
  );
}
