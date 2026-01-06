/**
 * MDX Components
 *
 * Custom components for rendering MDX content with enhanced styling.
 */

import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { AlertCircle, Info, Lightbulb, AlertTriangle, ExternalLink } from 'lucide-react'

// ============================================================================
// Code Block Component
// ============================================================================

interface CodeBlockProps {
  children: React.ReactNode
  className?: string
  language?: string
}

export function CodeBlock({ children, className, language }: CodeBlockProps) {
  // Extract language from className if provided (e.g., "language-javascript")
  const lang = language ?? className?.replace('language-', '') ?? 'text'

  return (
    <div className="relative my-6 rounded-lg overflow-hidden">
      {lang !== 'text' && (
        <div className="absolute top-0 right-0 px-3 py-1 text-xs font-mono text-fg-muted bg-surface-tertiary rounded-bl">
          {lang}
        </div>
      )}
      <pre className="p-4 bg-surface-secondary border border-border-light overflow-x-auto">
        <code className={`font-mono text-sm ${className ?? ''}`}>{children}</code>
      </pre>
    </div>
  )
}

// ============================================================================
// Callout Component
// ============================================================================

type CalloutVariant = 'info' | 'warning' | 'tip' | 'danger'

interface CalloutProps {
  children: React.ReactNode
  variant?: CalloutVariant
  title?: string
}

const calloutConfig: Record<
  CalloutVariant,
  { icon: React.ElementType; bg: string; border: string; iconColor: string }
> = {
  info: {
    icon: Info,
    bg: 'bg-blue-50 dark:bg-blue-950/30',
    border: 'border-blue-200 dark:border-blue-800',
    iconColor: 'text-blue-600 dark:text-blue-400',
  },
  warning: {
    icon: AlertTriangle,
    bg: 'bg-yellow-50 dark:bg-yellow-950/30',
    border: 'border-yellow-200 dark:border-yellow-800',
    iconColor: 'text-yellow-600 dark:text-yellow-400',
  },
  tip: {
    icon: Lightbulb,
    bg: 'bg-green-50 dark:bg-green-950/30',
    border: 'border-green-200 dark:border-green-800',
    iconColor: 'text-green-600 dark:text-green-400',
  },
  danger: {
    icon: AlertCircle,
    bg: 'bg-red-50 dark:bg-red-950/30',
    border: 'border-red-200 dark:border-red-800',
    iconColor: 'text-red-600 dark:text-red-400',
  },
}

export function Callout({ children, variant = 'info', title }: CalloutProps) {
  const config = calloutConfig[variant]
  const Icon = config.icon

  const defaultTitles: Record<CalloutVariant, string> = {
    info: 'Note',
    warning: 'Warning',
    tip: 'Tip',
    danger: 'Important',
  }

  return (
    <div
      className={`my-6 p-4 rounded-lg border ${config.bg} ${config.border}`}
      role="note"
    >
      <div className="flex items-start gap-3">
        <Icon className={`w-5 h-5 mt-0.5 flex-shrink-0 ${config.iconColor}`} />
        <div className="flex-1 min-w-0">
          <p className={`font-semibold text-fg mb-1`}>
            {title ?? defaultTitles[variant]}
          </p>
          <div className="text-body-sm text-fg-muted">{children}</div>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// Image with Caption Component
// ============================================================================

interface CaptionedImageProps {
  src: string
  alt: string
  caption?: string
  width?: number
  height?: number
}

export function CaptionedImage({
  src,
  alt,
  caption,
  width = 800,
  height = 450,
}: CaptionedImageProps) {
  return (
    <figure className="my-8">
      <div className="relative rounded-lg overflow-hidden bg-surface-secondary">
        <Image
          src={src}
          alt={alt}
          width={width}
          height={height}
          className="w-full h-auto"
        />
      </div>
      {caption && (
        <figcaption className="mt-3 text-center text-body-sm text-fg-muted">
          {caption}
        </figcaption>
      )}
    </figure>
  )
}

// ============================================================================
// Link Card Component
// ============================================================================

interface LinkCardProps {
  href: string
  title: string
  description?: string
  external?: boolean
}

export function LinkCard({
  href,
  title,
  description,
  external = false,
}: LinkCardProps) {
  const isExternal = external || href.startsWith('http')

  const CardWrapper = isExternal ? 'a' : Link

  return (
    <CardWrapper
      href={href}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      className="block my-4 p-4 rounded-lg border border-border-light bg-surface-secondary hover:border-brand-primary hover:bg-surface-hover transition-colors group"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-fg group-hover:text-brand transition-colors">
            {title}
          </h4>
          {description && (
            <p className="mt-1 text-body-sm text-fg-muted line-clamp-2">
              {description}
            </p>
          )}
          {isExternal && (
            <span className="inline-flex items-center gap-1 mt-2 text-body-xs text-fg-muted">
              {new URL(href).hostname}
            </span>
          )}
        </div>
        <ExternalLink
          className={`w-4 h-4 text-fg-muted ${isExternal ? 'opacity-100' : 'opacity-0'}`}
        />
      </div>
    </CardWrapper>
  )
}

// ============================================================================
// Steps Component
// ============================================================================

interface StepProps {
  title: string
  children: React.ReactNode
}

interface StepsProps {
  children: React.ReactNode
}

export function Steps({ children }: StepsProps) {
  return <div className="my-6 space-y-4">{children}</div>
}

export function Step({ title, children }: StepProps) {
  return (
    <div className="relative pl-8 pb-4 border-l-2 border-border-light last:border-transparent">
      <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-brand-primary border-2 border-surface" />
      <h4 className="font-semibold text-fg mb-2">{title}</h4>
      <div className="text-body-sm text-fg-muted">{children}</div>
    </div>
  )
}

// ============================================================================
// Custom Typography Components
// ============================================================================

export function Lead({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-body-lg text-fg-muted leading-relaxed mb-6">
      {children}
    </p>
  )
}

// ============================================================================
// MDX Components Export
// ============================================================================

export const mdxComponents = {
  // Override default elements
  h1: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h1
      className="text-heading-2xl font-semibold text-fg mt-8 mb-4 first:mt-0"
      {...props}
    />
  ),
  h2: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h2
      className="text-heading-xl font-semibold text-fg mt-8 mb-4"
      {...props}
    />
  ),
  h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3
      className="text-heading-lg font-semibold text-fg mt-6 mb-3"
      {...props}
    />
  ),
  h4: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h4
      className="text-heading-md font-semibold text-fg mt-6 mb-2"
      {...props}
    />
  ),
  p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="text-body-md text-fg mb-4 leading-relaxed" {...props} />
  ),
  a: (props: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a
      className="text-brand hover:text-brand-dark underline underline-offset-2"
      {...props}
    />
  ),
  ul: (props: React.HTMLAttributes<HTMLUListElement>) => (
    <ul className="list-disc list-inside mb-4 space-y-2 text-fg" {...props} />
  ),
  ol: (props: React.HTMLAttributes<HTMLOListElement>) => (
    <ol
      className="list-decimal list-inside mb-4 space-y-2 text-fg"
      {...props}
    />
  ),
  li: (props: React.HTMLAttributes<HTMLLIElement>) => (
    <li className="text-body-md leading-relaxed" {...props} />
  ),
  blockquote: (props: React.HTMLAttributes<HTMLQuoteElement>) => (
    <blockquote
      className="border-l-4 border-brand-primary pl-4 py-2 my-6 text-fg-muted italic"
      {...props}
    />
  ),
  hr: (props: React.HTMLAttributes<HTMLHRElement>) => (
    <hr className="my-8 border-border-light" {...props} />
  ),
  table: (props: React.HTMLAttributes<HTMLTableElement>) => (
    <div className="my-6 overflow-x-auto">
      <table className="w-full border-collapse" {...props} />
    </div>
  ),
  th: (props: React.ThHTMLAttributes<HTMLTableCellElement>) => (
    <th
      className="border border-border-light bg-surface-secondary px-4 py-2 text-left font-semibold text-fg"
      {...props}
    />
  ),
  td: (props: React.TdHTMLAttributes<HTMLTableCellElement>) => (
    <td className="border border-border-light px-4 py-2 text-fg" {...props} />
  ),
  pre: (props: React.HTMLAttributes<HTMLPreElement>) => {
    const { children, className } = props
    return <CodeBlock className={className}>{children}</CodeBlock>
  },
  code: (props: React.HTMLAttributes<HTMLElement>) => {
    // Check if it's inline code (not wrapped in pre)
    const isInline = typeof props.children === 'string'
    if (isInline) {
      return (
        <code
          className="px-1.5 py-0.5 rounded bg-surface-secondary text-sm font-mono text-fg"
          {...props}
        />
      )
    }
    return <code {...props} />
  },
  img: (props: React.ImgHTMLAttributes<HTMLImageElement>) => {
    const src = typeof props.src === 'string' ? props.src : ''
    return (
      <CaptionedImage
        src={src}
        alt={props.alt ?? ''}
        caption={props.title}
      />
    )
  },

  // Custom components
  Callout,
  CodeBlock,
  CaptionedImage,
  LinkCard,
  Steps,
  Step,
  Lead,
}

export type MDXComponents = typeof mdxComponents
