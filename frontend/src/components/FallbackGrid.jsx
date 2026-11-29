import React from 'react';
import {
  Thermometer,
  Brain,
  Wind,
  RotateCcw,
  Activity,
  Droplets,
  BatteryLow,
  HeartPulse,
  CheckCircle2
} from 'lucide-react';

export const SYMPTOM_TILES = [
  { id: 'bukhar', hinglish: 'Bukhar', hindi: 'बुखार', clinical: 'Fever', icon: Thermometer },
  { id: 'sar_dard', hinglish: 'Sar Dard', hindi: 'सर दर्द', clinical: 'Headache', icon: Brain },
  { id: 'khaansi', hinglish: 'Khaansi', hindi: 'खांसी', clinical: 'Cough', icon: Wind },
  { id: 'chakkar', hinglish: 'Chakkar', hindi: 'चक्कर', clinical: 'Dizziness', icon: RotateCcw },
  { id: 'pet_dard', hinglish: 'Pet Dard', hindi: 'पेट दर्द', clinical: 'Abdominal Pain', icon: Activity },
  { id: 'ulti', hinglish: 'Ulti', hindi: 'उल्टी', clinical: 'Vomiting', icon: Droplets },
  { id: 'kamzori', hinglish: 'Kamzori', hindi: 'कमजोरी', clinical: 'Weakness', icon: BatteryLow },
  { id: 'saans_dikkat', hinglish: 'Saans Dikkat', hindi: 'सांस दिक्कत', clinical: 'Dyspnea', icon: HeartPulse }
];

export default function FallbackGrid({ selectedTiles, onTileTap }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-gutter-sm">
        <h2 className="font-label text-label-md text-on-surface-variant font-semibold">
          Touch Fallback Grid (Tap symptom)
        </h2>
        <span className="font-body text-body-sm text-outline">
          8 common OPD symptoms
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
        {SYMPTOM_TILES.map((tile) => {
          const active = selectedTiles.includes(tile.id);
          const IconComp = tile.icon;
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onTileTap(tile)}
              className={`text-left p-gutter-sm rounded-lg border transition-all duration-state-change flex flex-col gap-1 active:scale-98 ${
                active
                  ? 'bg-primary-container border-primary text-on-primary-container shadow-xs ring-1 ring-primary'
                  : 'bg-surface-container-lowest border-outline-variant text-on-surface hover:border-primary/50 hover:bg-surface-container-low'
              }`}
            >
              <div className="flex items-center justify-between gap-gutter-xs">
                <IconComp
                  className={`w-4 h-4 ${
                    active ? 'text-primary' : 'text-on-surface-variant'
                  }`}
                />
                {active && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                )}
              </div>
              <span className="font-label text-label-md font-semibold mt-0.5">
                {tile.hinglish}
              </span>
              <span className="font-devanagari text-body-sm text-on-surface-variant">
                {tile.hindi}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
