# UX Design Principles & Consistency Guide

**Following DDD + Clean Architecture + Premium UX**

---

## 🎯 Core UX Principles

### 1. **Progressive Disclosure**
Show information in layers - start simple, reveal complexity as needed.

**Example:**
```typescript
// ✅ Good: Collapsible sections
<Accordion>
  <AccordionItem title="Basic Info" defaultOpen>
    <BasicForm />
  </AccordionItem>
  <AccordionItem title="Advanced Settings">
    <AdvancedForm />
  </AccordionItem>
</Accordion>
```

### 2. **Immediate Feedback**
Every action should provide instant visual feedback.

**Patterns:**
- Button loading states
- Toast notifications
- Optimistic updates
- Skeleton loaders

### 3. **Error Prevention**
Prevent errors before they happen.

**Examples:**
- Form validation on blur
- Confirmation dialogs for destructive actions
- Disabled states for invalid actions
- Clear error messages

### 4. **Consistency**
Same actions should work the same way everywhere.

**Standards:**
- Primary action: Right side, brand color
- Secondary action: Left side, outline variant
- Delete action: Red, requires confirmation
- Cancel: Outline variant, left side

---

## 🎨 Visual Hierarchy

### Page Structure

```
┌─────────────────────────────────────┐
│  Header (Breadcrumbs, Title, Actions)│  ← Primary actions
├─────────────────────────────────────┤
│  Filters/Search                     │  ← Secondary actions
├─────────────────────────────────────┤
│  Content Area                        │  ← Main content
│  ┌─────────┐ ┌─────────┐            │
│  │ Card 1  │ │ Card 2  │            │
│  └─────────┘ └─────────┘            │
├─────────────────────────────────────┤
│  Pagination                         │  ← Navigation
└─────────────────────────────────────┘
```

### Typography Hierarchy

```typescript
// Page Title
<h1 className="text-display-lg">Page Title</h1>

// Section Heading
<h2 className="text-heading-md">Section</h2>

// Subsection
<h3 className="text-heading-sm">Subsection</h3>

// Body Text
<p className="text-body-md">Regular content</p>

// Captions/Labels
<span className="text-label-sm">Label text</span>
```

---

## 🎭 Interaction Patterns

### Button Hierarchy

```typescript
// Primary Action (one per page)
<Button variant="primary">Save Changes</Button>

// Secondary Actions
<Button variant="outline">Cancel</Button>
<Button variant="ghost">More Options</Button>

// Destructive Actions
<Button variant="danger">Delete</Button>
```

### Form Patterns

```typescript
// ✅ Good: Clear labels, help text, errors
<Input
  label="Email Address"
  description="We'll never share your email"
  error={errors.email?.message}
  required
/>

// ❌ Bad: No context
<Input placeholder="Email" />
```

### Loading States

```typescript
// ✅ Good: Skeleton matches content
<DocumentCardSkeleton />

// ❌ Bad: Generic spinner
<Spinner />
```

### Empty States

```typescript
// ✅ Good: Actionable empty state
<EmptyState
  icon={<DocumentIcon />}
  title="No documents yet"
  description="Upload your first document to get started"
  action={<Button>Upload Document</Button>}
/>

// ❌ Bad: Just text
<p>No documents</p>
```

---

## 📐 Layout Patterns

### Dashboard Page Layout

```typescript
<div className="space-y-6">
  {/* Header Section */}
  <div className="flex items-center justify-between">
    <div>
      <h1 className="text-display-lg">Page Title</h1>
      <p className="text-body-md text-fg-muted mt-1">
        Page description
      </p>
    </div>
    <div className="flex gap-2">
      <Button variant="outline">Secondary</Button>
      <Button>Primary</Button>
    </div>
  </div>

  {/* Stats/Overview */}
  <StatsGrid stats={stats} />

  {/* Filters */}
  <div className="flex gap-4 flex-wrap">
    <Input placeholder="Search..." />
    <Select options={filterOptions} />
  </div>

  {/* Content Grid */}
  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
    {items.map(item => <Card key={item.id} data={item} />)}
  </div>
</div>
```

### Detail Page Layout

```typescript
<div className="space-y-6">
  {/* Breadcrumbs */}
  <Breadcrumbs items={breadcrumbs} />

  {/* Header */}
  <div className="flex items-start justify-between">
    <div>
      <h1 className="text-display-lg">{title}</h1>
      <Badge variant={statusVariant}>{status}</Badge>
    </div>
    <div className="flex gap-2">
      <Button variant="outline">Edit</Button>
      <Button variant="danger">Delete</Button>
    </div>
  </div>

  {/* Content Sections */}
  <Card>
    <Card.Header>Overview</Card.Header>
    <Card.Body>{overviewContent}</Card.Body>
  </Card>

  <Card>
    <Card.Header>Details</Card.Header>
    <Card.Body>{detailsContent}</Card.Body>
  </Card>
</div>
```

---

## 🎨 Color Usage Guidelines

### Semantic Colors

```typescript
// ✅ Use semantic tokens
className="bg-brand text-white"        // Primary actions
className="bg-success text-white"      // Success states
className="bg-error text-white"        // Error states
className="bg-warning text-white"      // Warning states
className="bg-info text-white"         // Info states
```

### Status Colors

```typescript
// Status badges
<Badge variant="success">Verified</Badge>
<Badge variant="warning">Pending</Badge>
<Badge variant="error">Rejected</Badge>
<Badge variant="info">Processing</Badge>
```

### Surface Colors

```typescript
// Backgrounds
className="bg-surface"              // Default background
className="bg-surface-raised"      // Elevated cards
className="bg-surface-hover"       // Hover states
className="bg-surface-tertiary"   // Subtle backgrounds
```

---

## ♿ Accessibility Standards

### WCAG 2.1 AA Compliance

**Required:**
- ✅ Color contrast ratio ≥ 4.5:1 (text)
- ✅ Color contrast ratio ≥ 3:1 (UI components)
- ✅ Keyboard navigation for all interactive elements
- ✅ Screen reader support (ARIA labels)
- ✅ Focus indicators visible
- ✅ Error messages associated with inputs

### Keyboard Navigation

```typescript
// ✅ All interactive elements keyboard accessible
<button
  onClick={handleClick}
  onKeyDown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      handleClick()
    }
  }}
>
  Action
</button>
```

### Screen Reader Support

```typescript
// ✅ Descriptive labels
<button aria-label="Delete document Bank Statement January 2024">
  <TrashIcon />
</button>

// ✅ Status announcements
<div role="status" aria-live="polite" aria-atomic="true">
  {statusMessage}
</div>

// ✅ Form associations
<label htmlFor="email">Email</label>
<Input id="email" aria-describedby="email-error" />
<div id="email-error" role="alert">{error}</div>
```

---

## 📱 Responsive Design Patterns

### Mobile-First Breakpoints

```typescript
// Grid: 1 col mobile → 2 cols tablet → 3 cols desktop
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"

// Flex: Stack mobile → Row desktop
className="flex flex-col md:flex-row gap-4"

// Text: Smaller mobile → Larger desktop
className="text-body-sm md:text-body-md lg:text-body-lg"

// Spacing: Tighter mobile → More spacious desktop
className="p-4 md:p-6 lg:p-8"
```

### Touch Targets

```typescript
// Minimum 44x44px for touch
<Button size="lg" />  // h-12 = 48px ✅
<Button size="md" />  // h-10 = 40px (add padding)
```

### Mobile Navigation

```typescript
// Hamburger menu for mobile
<MobileNav>
  <MobileNav.Trigger />
  <MobileNav.Content>
    {/* Navigation items */}
  </MobileNav.Content>
</MobileNav>
```

---

## 🎯 Consistency Checklist

### Visual Consistency

- [ ] Uses design tokens (not hardcoded colors)
- [ ] Follows typography scale
- [ ] Consistent spacing (4px grid)
- [ ] Consistent border radius
- [ ] Consistent shadows

### Interaction Consistency

- [ ] Button placement matches patterns
- [ ] Form validation consistent
- [ ] Error messages format consistent
- [ ] Loading states consistent
- [ ] Empty states consistent

### Navigation Consistency

- [ ] Breadcrumbs on detail pages
- [ ] Back buttons consistent
- [ ] Primary actions consistent
- [ ] Secondary actions consistent

---

## 🚀 Performance Best Practices

### Image Optimization

```typescript
import Image from 'next/image'

<Image
  src={imageUrl}
  alt="Descriptive alt text"
  width={400}
  height={300}
  loading="lazy"
  placeholder="blur"
/>
```

### Code Splitting

```typescript
// Lazy load heavy components
const HeavyChart = dynamic(() => import('./HeavyChart'), {
  loading: () => <ChartSkeleton />,
  ssr: false,
})
```

### Data Fetching

```typescript
// ✅ Use React Query with proper caching
const { data } = useQuery({
  queryKey: ['resource', id],
  queryFn: () => fetchResource(id),
  staleTime: 30000, // Cache for 30 seconds
})
```

---

## 📋 Quick Reference

### Common Patterns

**Page Header:**
```typescript
<div className="flex items-center justify-between">
  <div>
    <h1 className="text-display-lg">Title</h1>
    <p className="text-body-md text-fg-muted">Description</p>
  </div>
  <Button>Primary Action</Button>
</div>
```

**Card Grid:**
```typescript
<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
  {items.map(item => <Card key={item.id} data={item} />)}
</div>
```

**Form Layout:**
```typescript
<form className="space-y-6 max-w-2xl">
  <Input label="Field" {...register('field')} />
  <div className="flex gap-4 justify-end">
    <Button variant="outline">Cancel</Button>
    <Button type="submit">Submit</Button>
  </div>
</form>
```

**Loading State:**
```typescript
{isLoading ? (
  <Skeleton />
) : error ? (
  <ErrorState error={error} />
) : (
  <Content data={data} />
)}
```

---

## 🎓 Learning Resources

- [Page Creation Guide](./PAGE_CREATION_GUIDE.md) - How to structure pages
- [Component Patterns](./COMPONENT_PATTERNS.md) - Component best practices
- [Page Templates](./PAGE_TEMPLATES.md) - Copy-paste templates
- [Design System](./DESIGN_SYSTEM.md) - Full design tokens reference

---

**Remember:** Consistency + Accessibility + Performance = Great UX

