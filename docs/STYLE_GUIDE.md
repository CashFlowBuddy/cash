# Style Guide

This guide defines UI and implementation conventions for CashFlowBuddy.

## Design System Stack

- Tailwind CSS v4
- shadcn/ui components in `components/ui`
- Radix UI primitives under shadcn wrappers
- Lucide icons
- Theme switching via `next-themes`

Global theme tokens are defined in `app/globals.css` using CSS custom properties with light and dark variants.

## Core Principles

- Reuse existing primitives before adding custom one-off UI.
- Keep visual language neutral and marketplace-focused.
- Prefer composition of small components over large page-only markup.
- Keep interaction feedback explicit (loading states, disabled states, toasts).

## Colors and Tokens

Do not hardcode colors when a semantic token exists.

Use semantic classes:
- `bg-background`, `text-foreground`
- `text-muted-foreground`, `bg-muted`
- `bg-card`, `text-card-foreground`
- `bg-primary`, `text-primary-foreground`
- `border`, `ring`
- `text-destructive`, `bg-destructive`

Status colors may use contextual classes when needed (for example warning banners), but default to semantic tokens first.

## Typography

- Font is provided by root layout via Geist variables.
- Typical hierarchy:
  - Page title: `text-3xl font-bold`
  - Section title: `text-xl font-semibold`
  - Card title: `text-base` to `text-2xl` depending on context
  - Supporting text: `text-sm text-muted-foreground`

## Spacing and Layout

- Use centered responsive container pattern:
  - `mx-auto max-w-7xl px-4`
- Common vertical rhythm:
  - `space-y-4` or `space-y-6`
- Keep mobile-first classes and expand upward with `sm`, `md`, `lg`, `xl`.

## Components

### Preferred UI primitives

- Buttons: `components/ui/button`
- Inputs/Textareas/Selects: `components/ui/input`, `components/ui/textarea`, `components/ui/select`
- Structural surfaces: `components/ui/card`, `components/ui/dialog`, `components/ui/tabs`, `components/ui/sheet`
- Feedback: `components/ui/skeleton`, Sonner toasts

### Variants and utility merging

- Use component variants (`variant`, `size`) before custom class overrides.
- Use `cn(...)` from `lib/utils.ts` for conditional class composition.

## Forms and Validation UX

- Mark required fields clearly in labels.
- Validate on submit for basic required/number/file constraints.
- Display error toasts with actionable text.
- Disable submit/action buttons while pending.

## Loading and Error States

- Use spinner (`Loader2`) for center-block loading states.
- Use skeletons when preserving layout context is important.
- Always provide empty-state text for zero-content lists.

## Interaction Patterns

- Navigation actions should use:
  - `Link` for static navigation
  - `router.push/replace` for event-driven flows
- Destructive actions should use confirmation dialogs.
- Mutations should produce success/error toast feedback.

## Theming

- Theme support is handled globally with `ThemeProvider` and `ModeToggle`.
- New components must support both light and dark modes.
- Use semantic tokens instead of static light-only values.

## Icons

- Use Lucide icons.
- Keep icon sizing consistent:
  - small inline: `size-4`
  - medium action: `size-5`
  - larger status/hero: `size-6` to `size-10`

## Accessibility Baseline

- Keep button and input hit areas comfortable on mobile.
- Ensure meaningful labels and placeholders.
- Use proper semantic elements and dialog primitives.
- Preserve visible focus states (ring tokens are configured globally).

## When Adding New UI

Checklist:

1. Start with existing shadcn/ui primitives.
2. Apply semantic token classes, not raw colors.
3. Add loading, empty, and error states.
4. Ensure light and dark theme support.
5. Verify responsive behavior from mobile to desktop.
6. Keep copy concise and action-oriented.