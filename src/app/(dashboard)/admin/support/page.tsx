'use client'

/**
 * Support Ticket Management Page
 *
 * Admin dashboard for support ticket management:
 * - List of support tickets (open, in progress, resolved)
 * - Ticket details: user, subject, status, priority, created date
 * - Reply to tickets
 * - Assign to team members
 * - Close/reopen tickets
 * - Filter by status, priority
 */

import { useState, useMemo } from 'react'
import { Button, Badge, Input, Modal, ModalFooter, useToast } from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useAdminTickets,
  useAdminSupportStats,
  useSupportTeam,
  useUpdateAdminTicket,
  useAdminReplyToTicket,
  type AdminTicketFilters,
  type AdminSupportTicket,
} from '@/lib/react-query/hooks'

// ============================================================================
// Types
// ============================================================================

type TicketStatus = 'open' | 'in_progress' | 'waiting_customer' | 'resolved' | 'closed'
type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'
type TicketCategory = 'general' | 'verification' | 'billing' | 'technical' | 'account' | 'other'

// ============================================================================
// Mock Data (removed - using API now)
// ============================================================================
// Mock data removed - using API now


// ============================================================================
// Configuration
// ============================================================================

const statusConfig: Record<TicketStatus, { label: string; variant: Intent }> = {
  open: { label: 'Open', variant: 'info' },
  in_progress: { label: 'In Progress', variant: 'warning' },
  waiting_customer: { label: 'Waiting Customer', variant: 'secondary' },
  resolved: { label: 'Resolved', variant: 'success' },
  closed: { label: 'Closed', variant: 'secondary' },
}

const priorityConfig: Record<TicketPriority, { label: string; variant: Intent }> = {
  low: { label: 'Low', variant: 'secondary' },
  medium: { label: 'Medium', variant: 'info' },
  high: { label: 'High', variant: 'warning' },
  urgent: { label: 'Urgent', variant: 'danger' },
}

const categoryConfig: Record<TicketCategory, string> = {
  general: 'General',
  verification: 'Verification',
  billing: 'Billing',
  technical: 'Technical',
  account: 'Account',
  other: 'Other',
}

// ============================================================================
// Support Page
// ============================================================================

export default function AdminSupportPage() {
  const { success, error: showError } = useToast()
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'all'>('all')
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | 'all'>('all')
  const [selectedTicket, setSelectedTicket] = useState<AdminSupportTicket | null>(null)

  const filters: AdminTicketFilters = useMemo(() => ({
    search: searchQuery || undefined,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    priority: priorityFilter !== 'all' ? priorityFilter : undefined,
    category: categoryFilter !== 'all' ? categoryFilter : undefined,
    page: 1,
    limit: 50,
  }), [searchQuery, statusFilter, priorityFilter, categoryFilter])

  const { data: ticketsData, isLoading: _isLoading } = useAdminTickets(filters)
  const { data: stats } = useAdminSupportStats()
  const { data: teamMembers = [] } = useSupportTeam()
  const updateTicketMutation = useUpdateAdminTicket()
  const replyMutation = useAdminReplyToTicket()

  const tickets = ticketsData?.items ?? []
  const filteredTickets = tickets // API handles filtering

  // Stats
  const supportStats: StatItem[] = useMemo(() => {
    if (!stats) return []

    return [
      {
        label: 'Open Tickets',
        value: stats.openTickets.toString(),
        icon: <TicketIcon className="w-5 h-5" />,
        change: { value: 3, type: 'increase', period: 'today' },
      },
      {
        label: 'In Progress',
        value: stats.inProgressTickets.toString(),
        icon: <ProgressIcon className="w-5 h-5" />,
      },
      {
        label: 'Resolved Today',
        value: stats.resolvedToday.toString(),
        icon: <ResolvedIcon className="w-5 h-5" />,
        change: { value: 25, type: 'increase', period: 'vs yesterday' },
      },
      {
        label: 'Avg Response Time',
        value: `${stats.avgResponseTime.toFixed(1)}h`,
        icon: <TimeIcon className="w-5 h-5" />,
        change: { value: 10, type: 'decrease', period: 'this week' },
      },
    ]
  }, [stats])

  // Handle status change
  const handleStatusChange = async (ticketId: string, newStatus: TicketStatus) => {
    try {
      await updateTicketMutation.mutateAsync({
        ticketId,
        status: newStatus,
      })
      success('Ticket updated', `Ticket status changed to ${newStatus}`)
    } catch (err) {
      showError('Update failed', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Handle assignment
  const handleAssign = async (ticketId: string, assigneeId: string | null) => {
    try {
      await updateTicketMutation.mutateAsync({
        ticketId,
        assignedTo: assigneeId || undefined,
        status: assigneeId ? 'in_progress' : undefined,
      })
      success('Ticket assigned', assigneeId ? 'Ticket has been assigned' : 'Assignment removed')
    } catch (err) {
      showError('Assignment failed', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  // Handle reply
  const handleReply = async (ticketId: string, content: string) => {
    try {
      await replyMutation.mutateAsync({
        ticketId,
        content,
      })
      success('Reply sent', 'Your reply has been sent to the customer')
    } catch (err) {
      showError('Reply failed', err instanceof Error ? err.message : 'An unexpected error occurred')
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Support <span className="text-brand">Tickets</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage and respond to customer support requests
            </p>
          </div>

          <Button variant="secondary" size="lg">
            <RefreshIcon className="w-4 h-4 mr-2" />
            Refresh
          </Button>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <StatsGrid stats={supportStats} columns={4} />
      </section>

      {/* Filters */}
      <section
        className="bg-surface rounded-xl border border-border-light shadow-card p-4 animate-fade-up"
        style={{ animationDelay: '100ms' }}
      >
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="Search by ticket ID, subject, or user..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-label-sm text-fg-muted">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as TicketStatus | 'all')}
                className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="waiting_customer">Waiting Customer</option>
                <option value="resolved">Resolved</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-label-sm text-fg-muted">Priority:</span>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as TicketPriority | 'all')}
                className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-label-sm text-fg-muted">Category:</span>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as TicketCategory | 'all')}
                className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              >
                <option value="all">All Categories</option>
                {Object.entries(categoryConfig).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Tickets List */}
      <section className="space-y-4 animate-fade-up" style={{ animationDelay: '150ms' }}>
        {filteredTickets.length > 0 ? (
          filteredTickets.map((ticket, index) => (
            <TicketCard
              key={ticket.id}
              ticket={ticket}
              teamMembers={teamMembers as { id: string; name: string }[]}
              onViewDetails={() => setSelectedTicket(ticket)}
              onStatusChange={(status) => handleStatusChange(ticket.id, status)}
              onAssign={(assigneeId) => handleAssign(ticket.id, assigneeId)}
              style={{ animationDelay: `${(index + 4) * 50}ms` }}
            />
          ))
        ) : (
          <div className="bg-surface rounded-xl border border-border-light p-12 text-center">
            <TicketIcon className="w-12 h-12 text-fg-muted mx-auto mb-4" />
            <h3 className="text-heading-md text-fg mb-2">No tickets found</h3>
            <p className="text-body-md text-fg-muted">
              Try adjusting your filters to find what you are looking for
            </p>
          </div>
        )}

        {filteredTickets.length > 0 && (
          <div className="text-body-sm text-fg-muted">
            Showing {filteredTickets.length} of {tickets.length} tickets
          </div>
        )}
      </section>

      {/* Ticket Details Modal */}
      {selectedTicket && (
        <TicketDetailsModal
          ticket={selectedTicket}
          teamMembers={teamMembers as { id: string; name: string }[]}
          isOpen={!!selectedTicket}
          onClose={() => setSelectedTicket(null)}
          onStatusChange={(status) => handleStatusChange(selectedTicket.id, status)}
          onAssign={(assigneeId) => handleAssign(selectedTicket.id, assigneeId)}
          onReply={(content) => handleReply(selectedTicket.id, content)}
        />
      )}
    </div>
  )
}

// ============================================================================
// Ticket Card
// ============================================================================

interface TicketCardProps {
  ticket: AdminSupportTicket
  teamMembers: { id: string; name: string }[]
  onViewDetails: () => void
  onStatusChange: (status: TicketStatus) => void
  onAssign: (assigneeId: string | null) => void
  style?: React.CSSProperties
}

function TicketCard({
  ticket,
  teamMembers,
  onViewDetails,
  onStatusChange,
  onAssign,
  style,
}: TicketCardProps) {
  const assignedMember = teamMembers.find((m) => m.id === ticket.assignedTo)

  return (
    <div
      className={`
        bg-surface rounded-xl border shadow-card p-5 animate-fade-up cursor-pointer
        hover:shadow-card-hover transition-shadow
        ${ticket.priority === 'urgent' ? 'border-error/30' : 'border-border-light'}
      `}
      style={style}
      onClick={onViewDetails}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Info */}
        <div className="flex-1" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <code className="text-body-xs text-fg-muted bg-surface-tertiary px-2 py-0.5 rounded">
              {ticket.id}
            </code>
            <Badge variant={statusConfig[ticket.status as TicketStatus]?.variant ?? 'secondary'} size="sm" dot>
              {statusConfig[ticket.status as TicketStatus]?.label ?? ticket.status}
            </Badge>
            <Badge variant={priorityConfig[ticket.priority as TicketPriority]?.variant ?? 'secondary'} size="sm">
              {priorityConfig[ticket.priority as TicketPriority]?.label ?? ticket.priority}
            </Badge>
            <Badge variant="secondary" size="sm">
              {categoryConfig[ticket.category as TicketCategory] ?? ticket.category}
            </Badge>
          </div>

          <h3 className="text-label-md text-fg font-medium mb-1 cursor-pointer hover:text-brand" onClick={onViewDetails}>
            {ticket.subject}
          </h3>

          <p className="text-body-sm text-fg-muted line-clamp-1 mb-2">{ticket.description}</p>

          <div className="flex items-center gap-4 text-body-xs text-fg-muted">
            <span>
              {ticket.user.name} ({ticket.user.role})
            </span>
            <span>Created {formatRelativeTime(new Date(ticket.createdAt))}</span>
            <span>{ticket.messages.length} messages</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
          {/* Assignment */}
          <select
            value={ticket.assignedTo ?? ''}
            onChange={(e) => onAssign(e.target.value || null)}
            className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
          >
            <option value="">Unassigned</option>
            {teamMembers.map((member) => (
              <option key={member.id} value={member.id}>
                {member.name}
              </option>
            ))}
          </select>

          {/* Quick Status Change */}
          {ticket.status !== 'resolved' && ticket.status !== 'closed' ? (
            <Button variant="success" size="sm" onClick={() => onStatusChange('resolved')}>
              <CheckIcon className="w-4 h-4 mr-1" />
              Resolve
            </Button>
          ) : (
            <Button variant="secondary" size="sm" onClick={() => onStatusChange('open')}>
              <ReopenIcon className="w-4 h-4 mr-1" />
              Reopen
            </Button>
          )}
        </div>
      </div>

      {/* Assigned To indicator */}
      {assignedMember && (
        <div className="mt-3 pt-3 border-t border-border-light">
          <span className="text-body-xs text-fg-muted">
            Assigned to: <span className="text-fg font-medium">{assignedMember.name}</span>
          </span>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// Ticket Details Modal
// ============================================================================

interface TicketDetailsModalProps {
  ticket: AdminSupportTicket
  teamMembers: { id: string; name: string }[]
  isOpen: boolean
  onClose: () => void
  onStatusChange: (status: TicketStatus) => void
  onAssign: (assigneeId: string | null) => void
  onReply: (content: string) => void
}

function TicketDetailsModal({
  ticket,
  teamMembers,
  isOpen,
  onClose,
  onStatusChange,
  onAssign,
  onReply,
}: TicketDetailsModalProps) {
  const [replyContent, setReplyContent] = useState('')

  const handleSubmitReply = () => {
    if (!replyContent.trim()) return
    onReply(replyContent)
    setReplyContent('')
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Ticket ${ticket.id}`} size="lg">
      <div className="space-y-6">
        {/* Ticket Header */}
        <div>
          <div className="flex items-center gap-3 flex-wrap mb-2">
            <Badge variant={statusConfig[ticket.status as TicketStatus]?.variant ?? 'secondary'} size="sm" dot>
              {statusConfig[ticket.status as TicketStatus]?.label ?? ticket.status}
            </Badge>
            <Badge variant={priorityConfig[ticket.priority as TicketPriority]?.variant ?? 'secondary'} size="sm">
              {priorityConfig[ticket.priority as TicketPriority]?.label ?? ticket.priority}
            </Badge>
            <Badge variant="secondary" size="sm">
              {categoryConfig[ticket.category as TicketCategory] ?? ticket.category}
            </Badge>
          </div>
          <h3 className="text-heading-md text-fg">{ticket.subject}</h3>
        </div>

        {/* Customer Info */}
        <div className="bg-surface-tertiary rounded-lg p-4">
          <h4 className="text-label-sm text-fg-muted mb-2">Customer</h4>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-brand-primary-subtle flex items-center justify-center">
              <span className="text-label-sm text-brand font-semibold">
                {ticket.user.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </span>
            </div>
            <div>
              <p className="text-label-sm text-fg font-medium">{ticket.user.name}</p>
              <p className="text-body-xs text-fg-muted">{ticket.user.email} - {ticket.user.role}</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Status:</span>
            <select
              value={ticket.status}
              onChange={(e) => onStatusChange(e.target.value as TicketStatus)}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="waiting_customer">Waiting Customer</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-label-sm text-fg-muted">Assigned to:</span>
            <select
              value={ticket.assignedTo ?? ''}
              onChange={(e) => onAssign(e.target.value || null)}
              className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="">Unassigned</option>
              {teamMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Messages Thread */}
        <div>
          <h4 className="text-label-sm text-fg-muted mb-3">Conversation</h4>
          <div className="space-y-4 max-h-64 overflow-y-auto">
            {ticket.messages.map((message) => (
              <div
                key={message.id}
                className={`p-4 rounded-lg ${
                  message.authorRole === 'support'
                    ? 'bg-brand-primary-subtle ml-8'
                    : 'bg-surface-tertiary mr-8'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-label-sm text-fg font-medium">{message.author}</span>
                  <span className="text-body-xs text-fg-muted">
                    {formatRelativeTime(new Date(message.createdAt))}
                  </span>
                </div>
                <p className="text-body-sm text-fg">{message.content}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Reply Box */}
        {ticket.status !== 'closed' && (
          <div>
            <h4 className="text-label-sm text-fg-muted mb-2">Reply</h4>
            <textarea
              value={replyContent}
              onChange={(e) => setReplyContent(e.target.value)}
              placeholder="Type your reply here..."
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
              rows={4}
            />
            <div className="flex justify-end mt-2">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSubmitReply}
                disabled={!replyContent.trim()}
              >
                <SendIcon className="w-4 h-4 mr-1" />
                Send Reply
              </Button>
            </div>
          </div>
        )}
      </div>

      <ModalFooter>
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </ModalFooter>
    </Modal>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
  }).format(date)
}

// ============================================================================
// Icons
// ============================================================================

function TicketIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 010 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 010-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375z" />
    </svg>
  )
}

function ProgressIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function ResolvedIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function TimeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  )
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
    </svg>
  )
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  )
}

function CheckIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  )
}

function ReopenIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
    </svg>
  )
}

function SendIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
    </svg>
  )
}
