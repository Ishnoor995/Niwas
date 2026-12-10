import React from 'react';
import { CheckCircle2, AlertCircle, XCircle, Clock } from 'lucide-react';
import { formatDate, getBadgeExpiryStatus } from '../utils/verification';

export default function VerificationBadge({ status, label, date, variant, showDate = false }) {
  const expiry = date ? getBadgeExpiryStatus(date) : null;
  const isExpired = status === 'expired' || expiry?.expired;

  let config = {
    icon: Clock,
    color: 'text-[#A1ABA5]',
    bg: 'bg-white/5',
    border: 'border-white/10',
  };

  if (isExpired) {
    config = {
      icon: AlertCircle,
      color: 'text-amber-300',
      bg: 'bg-amber-500/15',
      border: 'border-amber-400/25',
    };
  } else if (status === 'verified' || status === 'reviewed') {
    config = {
      icon: CheckCircle2,
      color: 'text-emerald-300',
      bg: 'bg-emerald-500/15',
      border: 'border-emerald-400/25',
    };
  } else if (status === 'pending') {
    config = {
      icon: AlertCircle,
      color: 'text-amber-300',
      bg: 'bg-amber-500/15',
      border: 'border-amber-400/25',
    };
  } else if (status === 'failed' || status === 'rejected') {
    config = {
      icon: XCircle,
      color: 'text-red-300',
      bg: 'bg-red-500/15',
      border: 'border-red-400/25',
    };
  }

  const Icon = config.icon;
  let displayLabel;
  if (variant === 'identity' && (status === 'verified' || status === 'reviewed')) {
    displayLabel = isExpired
      ? 'Owner identity verified (re-check due)'
      : 'Owner identity verified';
  } else if (variant === 'papers' && (status === 'verified' || status === 'reviewed')) {
    displayLabel = date
      ? `Documents sighted and matched to owner on ${formatDate(date)}`
      : 'Documents sighted at in-person visit';
  } else {
    const raw = label || status || 'pending';
    displayLabel = raw
      .replaceAll('_', ' ')
      .replace(/(^\w|\s\w)/g, (word) => word.toUpperCase());
  }

  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${config.bg} ${config.color} ${config.border}`}>
      <Icon className="mr-1.5 h-3.5 w-3.5 shrink-0" />
      <span>{displayLabel}</span>
      {showDate && date && !variant && (
        <span className="ml-1 font-normal opacity-85">
          · Last verified on {formatDate(date)}{isExpired ? ' (Expired)' : ''}
        </span>
      )}
    </span>
  );
}
