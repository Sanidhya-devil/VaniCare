import React from 'react';
import { ShieldCheck, AlertTriangle, Siren } from 'lucide-react';

export default function UrgencyBanner({ urgency, rationale }) {
  const isEmergency = urgency === 'Emergency' || urgency === 'RED — Immediate Emergency Escalation';
  const isUrgent = urgency === 'Urgent' || urgency === 'Urgent Priority (Senior Citizen)';

  const config = isEmergency
    ? {
        banner: 'bg-emergency-container border-emergency/40 text-on-emergency-container ring-1 ring-emergency/30',
        badge: 'bg-emergency text-on-emergency font-bold shadow-sm animate-pulse',
        icon: Siren,
        label: 'EMERGENCY / तत्काल आपातकालीन'
      }
    : isUrgent
    ? {
        banner: 'bg-urgent-container border-urgent/40 text-on-urgent-container',
        badge: 'bg-urgent text-on-urgent font-bold shadow-xs',
        icon: AlertTriangle,
        label: 'URGENT / प्राथमिकता'
      }
    : {
        banner: 'bg-routine-container border-routine/40 text-on-routine-container',
        badge: 'bg-routine text-on-routine font-bold shadow-xs',
        icon: ShieldCheck,
        label: 'ROUTINE / गैर-आपातकालीन'
      };

  const IconComp = config.icon;

  return (
    <div
      className={`rounded-xl border p-gutter-md flex flex-col sm:flex-row sm:items-center gap-gutter-md transition-all ${config.banner}`}
      role="region"
      aria-label="Triage Urgency Status"
    >
      <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-label text-label-md shrink-0 self-start sm:self-center ${config.badge}`}>
        <IconComp className="w-4 h-4 shrink-0" />
        <span>{config.label}</span>
      </div>

      <p className="font-body text-body-md font-medium text-pretty leading-relaxed">
        {rationale}
      </p>
    </div>
  );
}
