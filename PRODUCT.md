# Product

<!-- impeccable:product-schema 1 -->

A one-page summary of `context/project-overview.md`, for Impeccable. When the two differ, `project-overview.md` is right.

## Platform

web

One React app for the browser, also packaged as an Android APK with Capacitor. Both use the same screens and the same design.

## Users

- **Liza, 38 (primary, owner).** Runs the money for a family of five in Bulacan. Mid-range Android phone. Pays electricity, water, internet and rent, and does the groceries. Uses the app only if adding an expense is faster than writing it down.
- **Marco, 41 (member).** Pays some bills on the way home and forgets to say so. Opens the app, records the payment and is done.
- **Nena, 67 (viewer).** Wants to see whether the water bill was paid. Needs larger text and nothing she can change by accident.
- **Jun, 34 (viewer, abroad).** Opens the browser version once a month to see what was paid, with the receipts.

These four are invented examples, not research findings.

## Product Purpose

HomeLedger helps a family record expenses, track monthly bills, keep photos of receipts and see what is due next. It succeeds when a family can use it for a full month, with or without a signal, and an expense takes under 15 seconds to add.

## Positioning

Due dates, proof of payment and the spending record in one place that every family member can open, online or not. A household is compared only with its own earlier months, never with other families.

## Operating Context

- Used one-handed on a phone, often in a hurry, often with no connection. The browser version is for longer sessions at a desk.
- Bills arrive on different days, in different forms, with amounts that change. Some are paid in parts.
- Payments happen elsewhere: cash, GCash, Maya, bank transfer or card. The app records them.

## Capabilities and Constraints

- Everything is saved on the device first. No screen waits for the network. Signing in and syncing are optional.
- Bill status is one of four, worked out from dates and payments: Paid, Upcoming, Due soon, Overdue.
- Amounts are Philippine pesos, kept as whole centavos.
- Ask answers questions about the household's own records and drafts forms. It never saves, and never shows an amount that is not in the records.
- Words on screen: bill, payment, expense, receipt, household. Never "transaction", "entry" or "document".
- Out of scope for version 1: paying bills, bank connections, reading receipts automatically, income, investments, iOS.
- Undecided: the final name and logo, the AI provider, where the browser version is hosted.

## Brand Commitments

- "HomeLedger" is a working name. Until the team supplies a logo, the name is set as text.
- `DESIGN.md` is the visual reference, as adapted in `context/ui-tokens.md` and `context/ui-rules.md`. Fonts, palette and direction are settled. CircleCI's name, logo and illustrations are never used.
- Plain, short sentences. No praise, blame or exclamation marks.

## Evidence on Hand

- Only invented sample data: the Reyes household in `@homeledger/mocks`. No testimonials, user counts or real receipts exist, and none may be made up.

## Product Principles

1. Never lose what someone typed or photographed.
2. The most frequent task, adding an expense, gets the fewest taps.
3. Say what the records show, and stop. No advice and no judgement.
4. Offline is normal, not an error.
5. Every fact has a word. Colour only supports it.

## Accessibility & Inclusion

- English and Filipino, both complete.
- Larger text (115 percent) and reduced motion are settings. Every screen holds up at the larger size.
- Text contrast of at least 4.5 to 1, and touch targets of at least 48 px.
