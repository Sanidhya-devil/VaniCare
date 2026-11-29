---
name: "VaniCare Clinical Voice"
description: "Calm, high-clarity bilingual clinical intake and triage design system for Indian outpatient clinics (OPDs)."
---

## Overview

VaniCare is a zero-typing, voice-first clinical intake and triage system built for fast-paced Indian outpatient clinics (OPDs). The interface balances two distinct moments in the same room: a warm, approachable, reassuring voice intake surface for patients speaking Hindi and Hinglish, and a crisp, scannable, clinical-grade SOAP summary dashboard for the doctor.

The design follows a **Tactile Soft Clinical** aesthetic: clean daylight surfaces (`#F7FAF8` / `#FFFFFF`), generous rounded corners (`16px` cards, `24px` chat bubbles), subtle 1px hairline borders, and strict semantic color discipline where green, amber, and red are reserved exclusively for triage urgency and voice-processing states.

## Colors

The palette pairs a clinical sky-teal primary (`#0284C7` / `#005C55`) with crisp white card surfaces and soft `#F0F9FF` (`sky-50`) patient speech bubbles. Triage and voice states use unambiguous semantic hues: emerald/sky for active listening, amber for processing and Urgent triage, green for Routine triage, and red for Emergency triage.

```yaml
colors:
  primary: "#0369A1"
  on-primary: "#FFFFFF"
  primary-container: "#E0F2FE"
  on-primary-container: "#003351"
  secondary: "#005C55"
  on-secondary: "#FFFFFF"
  secondary-container: "#D9E5E2"
  on-secondary-container: "#003733"
  patient-bubble: "#F0F9FF"
  on-patient-bubble: "#0F172A"
  listening-emerald: "#059669"
  listening-sky: "#0EA5E9"
  processing-amber: "#D97706"
  routine: "#15803D"
  on-routine: "#FFFFFF"
  routine-container: "#DCFCE7"
  on-routine-container: "#14532D"
  urgent: "#B45309"
  on-urgent: "#FFFFFF"
  urgent-container: "#FEF3C7"
  on-urgent-container: "#78350F"
  emergency: "#B91C1C"
  on-emergency: "#FFFFFF"
  emergency-container: "#FEE2E2"
  on-emergency-container: "#7F1D1D"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFDAD6"
  on-error-container: "#93000A"
  background: "#F8FAFC"
  on-background: "#0F172A"
  surface: "#F8FAFC"
  surface-container-lowest: "#FFFFFF"
  surface-container-low: "#F1F5F9"
  surface-container: "#E2E8F0"
  surface-container-high: "#CBD5E1"
  on-surface: "#0F172A"
  on-surface-variant: "#475569"
  outline: "#64748B"
  outline-variant: "#CBD5E1"
```

## Typography

Icons: Lucide

VaniCare pairs **Manrope** for crisp clinical headings and triage badges with **Public Sans** for scannable English/Hinglish body text, and **Noto Sans Devanagari** for legible Hindi script (`देवनागरी`) in patient speech bubbles, read-back confirmations, and symptom tiles.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Public Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Public Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Public Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  devanagari-lg:
    fontFamily: "Noto Sans Devanagari"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 26px
    letterSpacing: 0px
  devanagari-md:
    fontFamily: "Noto Sans Devanagari"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Manrope"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
```

## Layout & Spacing

On desktop and tablet (`>= 768px`), VaniCare uses an asymmetric split-screen layout: **40% left** for the Patient Voice Panel and **60% right** for the Doctor Clinical Dashboard, separated by a crisp 1px vertical divider. On smartphones (`< 768px`), each panel occupies the full viewport with a fixed bottom navigation bar switching between **Patient Intake** (mic icon) and **Doctor SOAP** (stethoscope icon).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Surfaces rely on tonal separation (`surface` `#F8FAFC` vs `surface-container-lowest` `#FFFFFF`) paired with crisp `1px` `outline-variant` borders and soft diffused ambient shadows (`0 2px 10px rgba(15, 23, 42, 0.04)`) on primary cards and floating popovers. No heavy drop shadows or dark-mode neon effects are used.

## Shapes

Cards and clinical containers use `16px` (`rounded-lg` / `rounded-2xl`) corners, bilingual speech bubbles use `24px` (`rounded-xl`) with directional tail corners, and status chips, urgency badges, and the 80px microphone button use `9999px` (`rounded-full`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion communicates live voice state and clinical updates without distracting the doctor or patient. The 80px microphone button emits a smooth radial pulse in emerald/sky while listening and transitions to a steady amber glow while processing speech. Chat bubbles and SOAP updates enter with a crisp 200ms deceleration curve.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  mic-pulse:
    duration: 1600ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
```

## Voice & Content Strategy

- **Patient-facing copy (Hindi & Hinglish):** Warm, respectful, everyday OPD phrasing (*"Maine ye samjha..."*, *"Sahi hai?"*, *"Kripya batayein"*). Always pair Devanagari or Hinglish clearly without medical jargon.
- **Doctor-facing copy (English Clinical):** Concise, scannable, neutral clinical phrasing. Never state a diagnosis in Assessment (`A`); always show triage level, clinical rationale, and red flags. Every translated clinical term exposes its original patient word on click.
- **Safety:** Always display *"No clinical exam performed"* under Objective (`O`) and *"Intake support only. The doctor makes all clinical decisions."* in the dashboard footer.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
