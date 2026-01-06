# Button Pattern Guide

This document outlines the standard button patterns used throughout the Doculet V2 application. All buttons must follow these patterns to ensure consistency and accessibility (WCAG 2.1 AA compliance).

## Color Contrast Requirements

All text must meet WCAG 2.1 AA standards:
- **Normal text**: Minimum 4.5:1 contrast ratio
- **Large text (18pt+)**: Minimum 3:1 contrast ratio
- **UI components**: Minimum 3:1 contrast ratio

## Button Variants

### Primary Actions

Use for the main action on a page or in a form.

```typescript
className="bg-brand text-white hover:bg-brand-hover active:opacity-90 focus-ring"
```

**Example:**
```tsx
<Button variant="primary">Submit</Button>
```

**When to use:**
- Primary form submissions
- Main call-to-action buttons
- Critical actions (Save, Confirm, etc.)

---

### Secondary Actions

Use for secondary actions that are less important than the primary action.

```typescript
className="bg-transparent text-fg border border-border-light hover:bg-surface-hover active:bg-surface-tertiary focus-ring"
```

**Example:**
```tsx
<Button variant="secondary">Cancel</Button>
```

**When to use:**
- Cancel buttons
- Secondary navigation
- Less critical actions

---

### Subtle Backgrounds (Static)

Use for badges, icons, or non-interactive elements with subtle backgrounds.

```typescript
className="bg-brand-primary-subtle text-brand"
```

**Important:** This pattern is for **static elements only** (no hover states). The contrast ratio is acceptable for static elements but not for interactive hover states.

**Example:**
```tsx
<span className="bg-brand-primary-subtle text-brand px-2 py-1 rounded">
  Badge
</span>
```

**When to use:**
- Status badges
- Icon backgrounds (non-interactive)
- Static indicators

---

### Subtle Backgrounds (Interactive)

Use for interactive elements like cards or buttons that need hover states.

```typescript
className="bg-brand-primary-subtle text-brand hover:bg-brand hover:text-white"
```

**Example:**
```tsx
<Link
  href="/path"
  className="bg-brand-primary-subtle text-brand hover:bg-brand hover:text-white transition-all"
>
  Action Card
</Link>
```

**When to use:**
- Quick action cards
- Interactive cards with hover effects
- Buttons with subtle initial state

---

### Info/Status Buttons

Use for informational actions or status indicators.

```typescript
// Light background variant
className="bg-info-bg text-info border-info/20"

// Solid background variant (buttons)
className="bg-info text-white hover:opacity-90"
```

**Example:**
```tsx
<Button variant="info">Learn More</Button>
```

**When to use:**
- Informational actions
- Help/documentation links
- Status indicators

---

## Common Patterns

### Quick Action Buttons

Used in dashboard sidebars and quick action sections.

```typescript
className="
  flex items-center gap-3 p-3
  rounded-lg
  text-fg hover:text-white
  bg-surface-tertiary hover:bg-brand
  transition-all duration-200
"
```

**Example:**
```tsx
<Link
  href="/admin/users"
  className="flex items-center gap-3 p-3 rounded-lg text-fg hover:text-white bg-surface-tertiary hover:bg-brand transition-all"
>
  <Icon />
  <span>Manage Users</span>
</Link>
```

---

### Quick Action Cards

Used in dashboard main content areas.

```typescript
// Brand variant
className="bg-brand-primary-subtle text-brand group-hover:bg-brand group-hover:text-white"

// Success variant
className="bg-success/10 text-success group-hover:bg-success group-hover:text-white"

// Gold variant
className="bg-brand-gold/10 text-brand-gold group-hover:bg-brand-gold group-hover:text-white"
```

**Example:**
```tsx
<Link
  href="/path"
  className="group flex items-center gap-3 p-3 rounded-xl bg-surface border border-border-light hover:border-border hover:shadow-card transition-all"
>
  <span className="p-2.5 rounded-xl bg-brand-primary-subtle text-brand group-hover:bg-brand group-hover:text-white transition-all">
    <Icon />
  </span>
  <div>
    <span className="text-label-sm text-fg block">Action</span>
    <span className="text-body-xs text-fg-muted">Description</span>
  </div>
</Link>
```

---

## Anti-Patterns (DO NOT USE)

### ❌ Poor Contrast Hover States

```typescript
// WRONG - Poor contrast
className="bg-surface-tertiary hover:bg-brand-primary-subtle text-fg hover:text-brand"
```

**Problem:** `bg-brand-primary-subtle` (8% opacity) with `text-brand` (dark blue) doesn't meet contrast requirements.

**Fix:**
```typescript
// CORRECT - Good contrast
className="bg-surface-tertiary hover:bg-brand text-fg hover:text-white"
```

---

### ❌ Colored Backgrounds with Dark Text

```typescript
// WRONG - Poor contrast
className="bg-brand text-brand"
className="bg-info text-info"
```

**Problem:** Dark text on colored backgrounds doesn't meet contrast requirements.

**Fix:**
```typescript
// CORRECT - White text on colored backgrounds
className="bg-brand text-white"
className="bg-info text-white"
```

---

### ❌ Static Elements with Hover States

```typescript
// WRONG - Static element shouldn't have hover
<span className="bg-brand-primary-subtle text-brand hover:bg-brand-primary-subtle">
  Badge
</span>
```

**Problem:** If it's static, remove hover. If it's interactive, use proper hover state.

**Fix:**
```typescript
// CORRECT - Either static or properly interactive
// Static:
<span className="bg-brand-primary-subtle text-brand">Badge</span>

// Interactive:
<Link className="bg-brand-primary-subtle text-brand hover:bg-brand hover:text-white">
  Action
</Link>
```

---

## Testing

Before committing, verify:

1. **Contrast Ratio**: Use browser DevTools or a contrast checker
   - Chrome DevTools: Lighthouse → Accessibility
   - Online: [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)

2. **Hover States**: Test all interactive elements
   - Ensure hover states have sufficient contrast
   - Verify transitions are smooth

3. **Focus States**: Test keyboard navigation
   - All interactive elements should have visible focus indicators
   - Use `focus-ring` utility class

---

## Design System Reference

See `src/interface/components/ui/button-variants.ts` for the complete button variant system.

See `src/app/globals.css` for color tokens and design system variables.

