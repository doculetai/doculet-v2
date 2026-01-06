'use client'

/**
 * Admin Emails Page
 *
 * Email template management and monitoring for administrators.
 */

import { useState } from 'react'
import { Button, Card, CardHeader, CardContent, Badge, Input } from '@/interface/components/ui'
import {
  useEmailTemplates,
  type EmailTemplate,
} from '@/lib/react-query/hooks'
import {
  Mail,
  Send,
  Eye,
  Edit,
  CheckCircle2,
  Clock,
  AlertCircle,
  Search,
  Filter,
} from 'lucide-react'
import { cn } from '@/lib/utils'

// ============================================================================
// Types
// ============================================================================

type TemplateCategory = 'all' | 'payment' | 'sharing' | 'security' | 'system'

// ============================================================================
// Components
// ============================================================================

function TemplateCard({ template }: { template: EmailTemplate }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-medium text-fg">{template.name}</h3>
            {template.subject && (
              <p className="text-body-sm text-fg-muted">{template.subject}</p>
            )}
          </div>
          <Badge variant={template.isActive ? 'success' : 'secondary'}>
            {template.isActive ? 'Active' : 'Disabled'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div>
            <span className="text-body-xs text-fg-muted">Slug</span>
            <p className="text-body-sm font-medium text-fg">{template.slug}</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Preview
            </Button>
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <Edit className="w-4 h-4" />
              Edit
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// Main Component
// ============================================================================

export default function AdminEmailsPage() {
  const [filter, setFilter] = useState<TemplateCategory>('all')
  const [searchQuery, setSearchQuery] = useState('')

  // Fetch email templates
  const { data: templates, isLoading, error } = useEmailTemplates()

  const emailTemplates = templates ?? []

  // Filter templates
  const filteredTemplates = emailTemplates.filter((template) => {
    if (searchQuery && !template.name.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false
    }
    return true
  })

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-48 bg-surface-tertiary rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Email Templates</h1>
          <p className="text-body-md text-fg-muted">Manage email templates and monitor delivery</p>
        </div>
        <Card className="border-status-error">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 text-status-error">
              <AlertCircle className="w-5 h-5" />
              <p className="text-body-sm">{error.message || 'Failed to load email templates'}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const filterOptions: { value: TemplateCategory; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: emailTemplates.length },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Email Templates</h1>
          <p className="text-body-md text-fg-muted">
            Manage email templates and monitor delivery performance
          </p>
        </div>
        <Button className="flex items-center gap-2">
          <Mail className="w-4 h-4" />
          New Template
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Mail className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Total Templates</p>
                <p className="text-heading-md font-semibold text-fg">{emailTemplates.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-success-subtle flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5 text-status-success" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Active</p>
                <p className="text-heading-md font-semibold text-fg">
                  {emailTemplates.filter((t) => t.isActive).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-status-warning-subtle flex items-center justify-center">
                <Clock className="w-5 h-5 text-status-warning" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Pending</p>
                <p className="text-heading-md font-semibold text-fg">
                  {emailTemplates.filter((t) => !t.isActive).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                <Send className="w-5 h-5 text-brand" />
              </div>
              <div>
                <p className="text-body-xs text-fg-muted">Sent Today</p>
                <p className="text-heading-md font-semibold text-fg">1,234</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-fg-muted" />
              <Input
                type="text"
                placeholder="Search templates..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Filter className="w-4 h-4 text-fg-muted" />
              {filterOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setFilter(option.value)}
                  className={cn(
                    'px-4 py-2 rounded-lg text-body-sm font-medium transition-colors',
                    filter === option.value
                      ? 'bg-brand text-white'
                      : 'bg-surface-tertiary text-fg hover:bg-surface-hover'
                  )}
                >
                  {option.label}
                  <Badge variant="secondary" className="ml-2">
                    {option.count}
                  </Badge>
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Templates Grid */}
      {filteredTemplates.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12">
              <Mail className="w-12 h-12 text-fg-muted mx-auto mb-4" />
              <h3 className="text-heading-md font-semibold text-fg mb-2">No templates found</h3>
              <p className="text-body-sm text-fg-muted">
                {searchQuery
                  ? 'Try adjusting your search or filters'
                  : 'Create your first email template to get started'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTemplates.map((template) => (
            <TemplateCard key={template.id} template={template} />
          ))}
        </div>
      )}
    </div>
  )
}

