"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { Check, Copy, ExternalLink, QrCode, Smartphone } from "lucide-react";
import {
  buildPaytmDeepLink,
  buildUpiPaymentUri,
  formatMoney,
} from "@/lib/billing";

interface PaytmQrCardProps {
  upiId: string;
  payeeName: string;
  amount: number;
  currency?: string;
  invoiceNumber: string;
  customQrImage?: string;
  compact?: boolean;
}

export function PaytmQrCard({
  upiId,
  payeeName,
  amount,
  currency = "INR",
  invoiceNumber,
  customQrImage,
  compact = false,
}: PaytmQrCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  const effectiveUpi = upiId?.trim() || "goisstudio@paytm";
  const upiUri = buildUpiPaymentUri({
    upiId: effectiveUpi,
    payeeName,
    amount,
    currency,
    invoiceNumber,
  });
  const paytmUri = buildPaytmDeepLink(upiUri);

  useEffect(() => {
    let active = true;
    if (customQrImage) {
      return;
    }
    QRCode.toDataURL(upiUri, {
      width: compact ? 160 : 220,
      margin: 1,
      color: {
        dark: "#002970",
        light: "#ffffff",
      },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [upiUri, customQrImage, compact]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(effectiveUpi);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures on non-HTTPS previews
    }
  };

  const displayImage = customQrImage || qrDataUrl;

  return (
    <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50/80 via-white to-indigo-50/50 p-4 print:border-slate-300 print:bg-white">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-sky-100">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#002970] text-white font-bold text-xs">
            P
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight text-[#002970]">
                Paytm
              </span>
              <span className="text-xs font-semibold text-[#00baf2]">
                UPI QR
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Scan with Paytm, GPay, PhonePe or BHIM
            </p>
          </div>
        </div>
        {amount > 0 && (
          <div className="text-right">
            <span className="block text-[10px] uppercase tracking-wider text-slate-500">
              Amount Due
            </span>
            <span className="text-sm font-bold text-slate-900 tabular-nums">
              {formatMoney(amount, currency)}
            </span>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-col sm:flex-row items-center gap-4">
        <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
          {displayImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displayImage}
              alt={`Paytm UPI QR for ${invoiceNumber}`}
              className={compact ? "h-32 w-32 object-contain" : "h-40 w-40 object-contain"}
            />
          ) : (
            <div
              className={`${
                compact ? "h-32 w-32" : "h-40 w-40"
              } flex items-center justify-center text-slate-400`}
            >
              <QrCode className="h-10 w-10 animate-pulse" />
            </div>
          )}
        </div>

        <div className="flex-1 w-full space-y-2.5 text-center sm:text-left">
          <div>
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
              UPI / Paytm ID
            </div>
            <div className="mt-1 flex items-center justify-center sm:justify-start gap-2">
              <code className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-mono font-semibold text-slate-800">
                {effectiveUpi}
              </code>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="no-print inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Pre-filled with invoice{" "}
            <span className="font-semibold text-slate-800">
              {invoiceNumber}
            </span>
            {amount > 0
              ? ` for ${formatMoney(amount, currency)}`
              : ""}.
          </p>

          {amount > 0 && (
            <div className="no-print flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <a
                href={paytmUri}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#002970] px-3 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#001f57] transition"
              >
                <Smartphone className="h-3.5 w-3.5" />
                Pay via Paytm App
              </a>
              <a
                href={upiUri}
                className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#002970] hover:bg-sky-50 transition"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Any UPI App
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
