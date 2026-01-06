'use client'

/**
 * ProgramCard Component
 *
 * Displays a university program with:
 * - Program info (name, code, faculty)
 * - Application statistics
 * - Document requirements summary
 * - Edit action
 */

import { Badge, Button } from '@/interface/components/ui'
import type { CSSProperties } from 'react'

// ============================================================================
// Types
// ============================================================================

export type ProgramLevel = 'undergraduate' | 'postgraduate' | 'diploma'
export type ProgramMode = 'full_time' | 'part_time' | 'distance'

export interface DocumentRequirement {
  id: string
  type: string
  required: boolean
  description?: string
}

export interface Program {
  id: string
  name: string
  code: string
  faculty: string
  level: ProgramLevel
  mode: ProgramMode
  duration: number
  description: string
  minimumJambScore: number
  documentRequirements: DocumentRequirement[]
  activeApplications: number
  enrolledStudents: number
  isActive: boolean
}

export interface ProgramCardProps {
  program: Program
  onEdit?: () => void
  className?: string
  style?: CSSProperties
}

// ============================================================================
// Helper Functions
// ============================================================================

function getLevelLabel(level: ProgramLevel): string {
  const labels = {
    undergraduate: 'Undergraduate',
    postgraduate: 'Postgraduate',
    diploma: 'Diploma',
  }
  return labels[level]
}

function getModeLabel(mode: ProgramMode): string {
  const labels = {
    full_time: 'Full Time',
    part_time: 'Part Time',
    distance: 'Distance',
  }
  return labels[mode]
}

// ============================================================================
// ProgramCard Component
// ============================================================================

export function ProgramCard({
  program,
  onEdit,
  className = '',
  style,
}: ProgramCardProps) {
  const requiredDocs = program.documentRequirements.filter((d) => d.required).length
  const totalDocs = program.documentRequirements.length

  return (
    <article
      className={`
        group relative
        bg-surface rounded-xl
        border border-border-light
        shadow-card
        overflow-hidden
        transition-all duration-200 ease-smooth
        hover:shadow-card-hover
        ${!program.isActive ? 'opacity-75' : ''}
        ${className}
      `}
      style={style}
    >
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-label-xs text-fg-muted font-mono">{program.code}</span>
              <Badge
                variant={program.isActive ? 'success' : 'secondary'}
                size="sm"
              >
                {program.isActive ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            <h3 className="text-label-md text-fg font-medium truncate group-hover:text-brand transition-colors">
              {program.name}
            </h3>
            <p className="text-body-sm text-fg-muted">{program.faculty}</p>
          </div>
          {onEdit && (
            <Button variant="secondary" size="sm" onClick={onEdit}>
              <EditIcon className="w-4 h-4" />
            </Button>
          )}
        </div>

        {/* Description */}
        <p className="text-body-sm text-fg-muted line-clamp-2 mb-4">
          {program.description}
        </p>

        {/* Program Details */}
        <div className="grid grid-cols-2 gap-3 mb-4 p-3 bg-surface-tertiary rounded-lg">
          <div>
            <p className="text-label-xs text-fg-muted">Level</p>
            <p className="text-body-sm text-fg">{getLevelLabel(program.level)}</p>
          </div>
          <div>
            <p className="text-label-xs text-fg-muted">Mode</p>
            <p className="text-body-sm text-fg">{getModeLabel(program.mode)}</p>
          </div>
          <div>
            <p className="text-label-xs text-fg-muted">Duration</p>
            <p className="text-body-sm text-fg">{program.duration} years</p>
          </div>
          <div>
            <p className="text-label-xs text-fg-muted">Min. JAMB</p>
            <p className="text-body-sm text-fg">
              {program.minimumJambScore > 0 ? program.minimumJambScore : 'N/A'}
            </p>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
              <ApplicationIcon className="w-4 h-4 text-brand" />
            </div>
            <div>
              <p className="text-heading-sm text-fg">{program.activeApplications}</p>
              <p className="text-label-xs text-fg-muted">Applications</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-success-bg flex items-center justify-center">
              <StudentsIcon className="w-4 h-4 text-success" />
            </div>
            <div>
              <p className="text-heading-sm text-fg">{program.enrolledStudents}</p>
              <p className="text-label-xs text-fg-muted">Enrolled</p>
            </div>
          </div>
        </div>

        {/* Document Requirements */}
        <div className="pt-4 border-t border-border-light">
          <div className="flex items-center justify-between mb-2">
            <span className="text-label-xs text-fg-muted">Document Requirements</span>
            <span className="text-body-xs text-fg">
              {requiredDocs} required / {totalDocs} total
            </span>
          </div>
          <div className="flex flex-wrap gap-1">
            {program.documentRequirements.slice(0, 4).map((doc) => (
              <span
                key={doc.id}
                className={`
                  inline-flex items-center gap-1 px-2 py-0.5 rounded text-body-xs
                  ${doc.required ? 'bg-brand-primary-subtle text-brand' : 'bg-surface-tertiary text-fg-muted'}
                `}
              >
                {doc.required && <RequiredIcon className="w-3 h-3" />}
                {doc.type}
              </span>
            ))}
            {program.documentRequirements.length > 4 && (
              <span className="inline-flex items-center px-2 py-0.5 bg-surface-tertiary rounded text-body-xs text-fg-muted">
                +{program.documentRequirements.length - 4} more
              </span>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

// ============================================================================
// Icons
// ============================================================================

function EditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  )
}

function ApplicationIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
    </svg>
  )
}

function StudentsIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.436 60.436 0 00-.491 6.347A48.627 48.627 0 0112 20.904a48.627 48.627 0 018.232-4.41 60.46 60.46 0 00-.491-6.347m-15.482 0a50.57 50.57 0 00-2.658-.813A59.905 59.905 0 0112 3.493a59.902 59.902 0 0110.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.697 50.697 0 0112 13.489a50.702 50.702 0 017.74-3.342M6.75 15a.75.75 0 100-1.5.75.75 0 000 1.5zm0 0v-3.675A55.378 55.378 0 0112 8.443m-7.007 11.55A5.981 5.981 0 006.75 15.75v-1.5" />
    </svg>
  )
}

function RequiredIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 20 20">
      <path fillRule="evenodd" d="M10.868 2.884c-.321-.772-1.415-.772-1.736 0l-1.83 4.401-4.753.381c-.833.067-1.171 1.107-.536 1.651l3.62 3.102-1.106 4.637c-.194.813.691 1.456 1.405 1.02L10 15.591l4.069 2.485c.713.436 1.598-.207 1.404-1.02l-1.106-4.637 3.62-3.102c.635-.544.297-1.584-.536-1.65l-4.752-.382-1.831-4.401z" clipRule="evenodd" />
    </svg>
  )
}

export default ProgramCard
