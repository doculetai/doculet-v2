'use client'

/**
 * Admin Content Management (CMS) Page
 *
 * Content management for platform administrators:
 * - FAQ management (create, edit, delete)
 * - Static page content (about, terms, privacy)
 * - Email template management
 * - Announcement banner control
 * - Simple markdown editing
 */

import { useState, useMemo } from 'react'
import {
  Button,
  Badge,
  Input,
  Modal,
  ModalFooter,
} from '@/interface/components/ui'
import { StatsGrid, type StatItem } from '@/interface/components/layout'
import type { Intent } from '@/interface/components/ui/types'
import {
  useFAQs,
  useCreateFAQ,
  useUpdateFAQ,
  useDeleteFAQ,
  useStaticPages,
  useUpdateStaticPage,
  useEmailTemplates,
  useUpdateEmailTemplate,
  useAnnouncements,
  useCreateAnnouncement,
  useUpdateAnnouncement,
  useDeleteAnnouncement,
  type FAQ,
  type StaticPage,
  type EmailTemplate,
  type Announcement,
} from '@/lib/react-query/hooks'

// ============================================================================
// Configuration
// ============================================================================

type ContentTab = 'faqs' | 'pages' | 'emails' | 'announcements'

const tabConfig: Record<ContentTab, { label: string; icon: React.ReactNode }> = {
  faqs: { label: 'FAQs', icon: <QuestionIcon className="w-4 h-4" /> },
  pages: { label: 'Static Pages', icon: <DocumentIcon className="w-4 h-4" /> },
  emails: { label: 'Email Templates', icon: <MailIcon className="w-4 h-4" /> },
  announcements: { label: 'Announcements', icon: <MegaphoneIcon className="w-4 h-4" /> },
}

const announcementTypeConfig: Record<Announcement['type'], { label: string; variant: Intent }> = {
  info: { label: 'Info', variant: 'info' },
  warning: { label: 'Warning', variant: 'warning' },
  success: { label: 'Success', variant: 'success' },
  error: { label: 'Error', variant: 'danger' },
}

// ============================================================================
// Content Page
// ============================================================================

export default function AdminContentPage() {
  const [activeTab, setActiveTab] = useState<ContentTab>('faqs')

  // Fetch all content data
  const { data: faqs, isLoading: faqsLoading } = useFAQs()
  const { data: pages, isLoading: pagesLoading } = useStaticPages()
  const { data: emails, isLoading: emailsLoading } = useEmailTemplates()
  const { data: announcements, isLoading: announcementsLoading } = useAnnouncements()

  const isLoading = faqsLoading || pagesLoading || emailsLoading || announcementsLoading

  // Stats
  const stats: StatItem[] = useMemo(() => [
    {
      label: 'FAQs',
      value: faqs?.length ?? 0,
      icon: <QuestionIcon className="w-5 h-5" />,
    },
    {
      label: 'Static Pages',
      value: pages?.length ?? 0,
      icon: <DocumentIcon className="w-5 h-5" />,
    },
    {
      label: 'Email Templates',
      value: emails?.length ?? 0,
      icon: <MailIcon className="w-5 h-5" />,
    },
    {
      label: 'Active Announcements',
      value: announcements?.filter((a) => a.isActive).length ?? 0,
      icon: <MegaphoneIcon className="w-5 h-5" />,
    },
  ], [faqs, pages, emails, announcements])

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="h-8 w-48 bg-surface-raised rounded animate-pulse" />
            <div className="h-5 w-64 bg-surface-raised rounded animate-pulse mt-2" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-surface-raised rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-96 bg-surface-raised rounded-xl animate-pulse" />
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="animate-fade-up">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-heading-xl text-fg">
              Content <span className="text-brand">Management</span>
            </h1>
            <p className="text-body-md text-fg-muted mt-1">
              Manage FAQs, static pages, email templates, and announcements
            </p>
          </div>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="animate-fade-up" style={{ animationDelay: '50ms' }}>
        <StatsGrid stats={stats} columns={4} />
      </section>

      {/* Tabs */}
      <section className="animate-fade-up" style={{ animationDelay: '100ms' }}>
        <div className="bg-surface rounded-xl border border-border-light shadow-card overflow-hidden">
          {/* Tab Navigation */}
          <div className="flex border-b border-border-light">
            {(Object.keys(tabConfig) as ContentTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`
                  flex items-center gap-2 px-6 py-4 text-label-sm font-medium
                  transition-colors duration-150 border-b-2 -mb-px
                  ${activeTab === tab
                    ? 'text-brand border-brand bg-brand/5'
                    : 'text-fg-muted border-transparent hover:text-fg hover:bg-surface-hover'
                  }
                `}
              >
                {tabConfig[tab].icon}
                {tabConfig[tab].label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-6">
            {activeTab === 'faqs' && <FAQsTab faqs={faqs ?? []} />}
            {activeTab === 'pages' && <PagesTab pages={pages ?? []} />}
            {activeTab === 'emails' && <EmailsTab emails={emails ?? []} />}
            {activeTab === 'announcements' && <AnnouncementsTab announcements={announcements ?? []} />}
          </div>
        </div>
      </section>
    </div>
  )
}

// ============================================================================
// FAQs Tab
// ============================================================================

function FAQsTab({ faqs }: { faqs: FAQ[] }) {
  const [showModal, setShowModal] = useState(false)
  const [editingFaq, setEditingFaq] = useState<FAQ | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')

  const createFaq = useCreateFAQ()
  const updateFaq = useUpdateFAQ()
  const deleteFaq = useDeleteFAQ()

  // Get unique categories
  const categories = useMemo(() => {
    const cats = new Set(faqs.map((f) => f.category))
    return Array.from(cats).sort()
  }, [faqs])

  // Filter FAQs
  const filteredFaqs = useMemo(() => {
    return faqs.filter((faq) => {
      const matchesSearch =
        !searchQuery ||
        faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory = !categoryFilter || faq.category === categoryFilter
      return matchesSearch && matchesCategory
    })
  }, [faqs, searchQuery, categoryFilter])

  const handleSave = async (data: { question: string; answer: string; category: string; isPublished: boolean }) => {
    if (editingFaq) {
      await updateFaq.mutateAsync({ id: editingFaq.id, ...data })
    } else {
      await createFaq.mutateAsync(data)
    }
    setShowModal(false)
    setEditingFaq(null)
  }

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this FAQ?')) {
      await deleteFaq.mutateAsync(id)
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-1">
          <div className="flex-1 max-w-md">
            <Input
              placeholder="Search FAQs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              startIcon={<SearchIcon className="w-4 h-4" />}
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setEditingFaq(null)
            setShowModal(true)
          }}
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          Add FAQ
        </Button>
      </div>

      {/* FAQ List */}
      <div className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <div className="py-12 text-center">
            <QuestionIcon className="w-12 h-12 text-fg-muted mx-auto mb-3" />
            <p className="text-body-md text-fg-muted">No FAQs found</p>
          </div>
        ) : (
          filteredFaqs.map((faq) => (
            <div
              key={faq.id}
              className="bg-surface-cream rounded-lg border border-border-light p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-label-md text-fg font-medium">{faq.question}</h3>
                    <Badge
                      variant={faq.isPublished ? 'success' : 'secondary'}
                      size="sm"
                    >
                      {faq.isPublished ? 'Published' : 'Draft'}
                    </Badge>
                    <Badge variant="info" size="sm">
                      {faq.category}
                    </Badge>
                  </div>
                  <p className="text-body-sm text-fg-muted line-clamp-2">{faq.answer}</p>
                  <p className="text-body-xs text-fg-disabled mt-2">
                    Last updated: {formatDate(new Date(faq.updatedAt))}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingFaq(faq)
                      setShowModal(true)
                    }}
                  >
                    <EditIcon className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(faq.id)}
                  >
                    <TrashIcon className="w-4 h-4 text-error" />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* FAQ Modal */}
      <FAQModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingFaq(null)
        }}
        faq={editingFaq}
        categories={categories}
        onSave={handleSave}
        isLoading={createFaq.isPending || updateFaq.isPending}
      />
    </div>
  )
}

function FAQModal({
  isOpen,
  onClose,
  faq,
  categories,
  onSave,
  isLoading,
}: {
  isOpen: boolean
  onClose: () => void
  faq: FAQ | null
  categories: string[]
  onSave: (data: { question: string; answer: string; category: string; isPublished: boolean }) => Promise<void>
  isLoading: boolean
}) {
  const [formData, setFormData] = useState({
    question: faq?.question ?? '',
    answer: faq?.answer ?? '',
    category: faq?.category ?? '',
    isPublished: faq?.isPublished ?? false,
  })

  // Reset form when faq changes
  useState(() => {
    setFormData({
      question: faq?.question ?? '',
      answer: faq?.answer ?? '',
      category: faq?.category ?? '',
      isPublished: faq?.isPublished ?? false,
    })
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave(formData)
  }

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={faq ? 'Edit FAQ' : 'Add FAQ'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Question"
          placeholder="Enter the question..."
          value={formData.question}
          onChange={(e) => setFormData((f) => ({ ...f, question: e.target.value }))}
          required
        />

        <div>
          <label className="block text-label-sm font-medium text-fg mb-1.5">Answer</label>
          <textarea
            value={formData.answer}
            onChange={(e) => setFormData((f) => ({ ...f, answer: e.target.value }))}
            placeholder="Enter the answer (supports markdown)..."
            className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none font-mono"
            rows={6}
            required
          />
          <p className="text-body-xs text-fg-muted mt-1">Markdown formatting is supported</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-label-sm font-medium text-fg mb-1.5">Category</label>
            <input
              list="categories"
              value={formData.category}
              onChange={(e) => setFormData((f) => ({ ...f, category: e.target.value }))}
              placeholder="Select or enter category..."
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
              required
            />
            <datalist id="categories">
              {categories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div className="flex items-center">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isPublished}
                onChange={(e) => setFormData((f) => ({ ...f, isPublished: e.target.checked }))}
                className="w-4 h-4 rounded border-border text-brand accent-brand focus:ring-2 focus:ring-brand/20"
              />
              <span className="text-label-sm text-fg">Published</span>
            </label>
          </div>
        </div>

        <ModalFooter>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={isLoading}>
            {faq ? 'Save Changes' : 'Add FAQ'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}

// ============================================================================
// Static Pages Tab
// ============================================================================

function PagesTab({ pages }: { pages: StaticPage[] }) {
  const [editingPage, setEditingPage] = useState<StaticPage | null>(null)
  const [showModal, setShowModal] = useState(false)

  const updatePage = useUpdateStaticPage()

  const handleSave = async (data: { content: string; metaDescription?: string; isPublished: boolean }) => {
    if (!editingPage) return
    await updatePage.mutateAsync({
      slug: editingPage.slug,
      ...data,
    })
    setShowModal(false)
    setEditingPage(null)
  }

  return (
    <div className="space-y-4">
      <p className="text-body-sm text-fg-muted">
        Edit static pages like About, Terms of Service, and Privacy Policy.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pages.map((page) => (
          <div
            key={page.slug}
            className="bg-surface-cream rounded-lg border border-border-light p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="text-label-md text-fg font-medium">{page.title}</h3>
                <p className="text-body-xs text-fg-muted">/{page.slug}</p>
              </div>
              <Badge
                variant={page.isPublished ? 'success' : 'secondary'}
                size="sm"
              >
                {page.isPublished ? 'Published' : 'Draft'}
              </Badge>
            </div>

            {page.metaDescription && (
              <p className="text-body-sm text-fg-muted mb-3 line-clamp-2">
                {page.metaDescription}
              </p>
            )}

            <div className="flex items-center justify-between">
              <p className="text-body-xs text-fg-disabled">
                Updated: {formatDate(new Date(page.updatedAt))}
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditingPage(page)
                  setShowModal(true)
                }}
              >
                <EditIcon className="w-4 h-4 mr-1" />
                Edit
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Page Edit Modal */}
      <Modal
        open={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingPage(null)
        }}
        title={`Edit ${editingPage?.title ?? 'Page'}`}
        size="xl"
      >
        {editingPage && (
          <PageEditForm
            page={editingPage}
            onSave={handleSave}
            onCancel={() => {
              setShowModal(false)
              setEditingPage(null)
            }}
            isLoading={updatePage.isPending}
          />
        )}
      </Modal>
    </div>
  )
}

function PageEditForm({
  page,
  onSave,
  onCancel,
  isLoading,
}: {
  page: StaticPage
  onSave: (data: { content: string; metaDescription?: string; isPublished: boolean }) => Promise<void>
  onCancel: () => void
  isLoading: boolean
}) {
  const [formData, setFormData] = useState({
    content: page.content,
    metaDescription: page.metaDescription ?? '',
    isPublished: page.isPublished,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave({
      ...formData,
      metaDescription: formData.metaDescription || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Meta Description"
        placeholder="SEO meta description..."
        value={formData.metaDescription}
        onChange={(e) => setFormData((f) => ({ ...f, metaDescription: e.target.value }))}
      />

      <div>
        <label className="block text-label-sm font-medium text-fg mb-1.5">Content (Markdown)</label>
        <textarea
          value={formData.content}
          onChange={(e) => setFormData((f) => ({ ...f, content: e.target.value }))}
          placeholder="Enter page content in markdown..."
          className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none font-mono"
          rows={16}
          required
        />
        <p className="text-body-xs text-fg-muted mt-1">Markdown formatting is supported</p>
      </div>

      <div className="flex items-center">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.isPublished}
            onChange={(e) => setFormData((f) => ({ ...f, isPublished: e.target.checked }))}
            className="w-4 h-4 rounded border-border text-brand accent-brand focus:ring-2 focus:ring-brand/20"
          />
          <span className="text-label-sm text-fg">Published</span>
        </label>
      </div>

      <ModalFooter>
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" loading={isLoading}>
          Save Changes
        </Button>
      </ModalFooter>
    </form>
  )
}

// ============================================================================
// Email Templates Tab
// ============================================================================

function EmailsTab({ emails }: { emails: EmailTemplate[] }) {
  const [editingEmail, setEditingEmail] = useState<EmailTemplate | null>(null)
  const [showModal, setShowModal] = useState(false)

  const updateEmail = useUpdateEmailTemplate()

  const handleSave = async (data: { subject: string; htmlContent: string; textContent?: string; isActive: boolean }) => {
    if (!editingEmail) return
    await updateEmail.mutateAsync({
      id: editingEmail.id,
      ...data,
    })
    setShowModal(false)
    setEditingEmail(null)
  }

  return (
    <div className="space-y-4">
      <p className="text-body-sm text-fg-muted">
        Manage email templates sent to users for various events.
      </p>

      <div className="space-y-3">
        {emails.map((email) => (
          <div
            key={email.id}
            className="bg-surface-cream rounded-lg border border-border-light p-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-label-md text-fg font-medium">{email.name}</h3>
                  <Badge
                    variant={email.isActive ? 'success' : 'secondary'}
                    size="sm"
                  >
                    {email.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <p className="text-body-sm text-fg-muted mb-2">{email.subject}</p>
                <div className="flex items-center gap-2">
                  <span className="text-body-xs text-fg-disabled">Variables:</span>
                  {email.variables.map((v) => (
                    <Badge key={v} variant="secondary" size="sm">
                      {`{{${v}}}`}
                    </Badge>
                  ))}
                </div>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setEditingEmail(email)
                  setShowModal(true)
                }}
              >
                <EditIcon className="w-4 h-4 mr-1" />
                Edit
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Email Edit Modal */}
      <Modal
        open={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingEmail(null)
        }}
        title={`Edit ${editingEmail?.name ?? 'Template'}`}
        size="xl"
      >
        {editingEmail && (
          <EmailEditForm
            email={editingEmail}
            onSave={handleSave}
            onCancel={() => {
              setShowModal(false)
              setEditingEmail(null)
            }}
            isLoading={updateEmail.isPending}
          />
        )}
      </Modal>
    </div>
  )
}

function EmailEditForm({
  email,
  onSave,
  onCancel,
  isLoading,
}: {
  email: EmailTemplate
  onSave: (data: { subject: string; htmlContent: string; textContent?: string; isActive: boolean }) => Promise<void>
  onCancel: () => void
  isLoading: boolean
}) {
  const [formData, setFormData] = useState({
    subject: email.subject,
    htmlContent: email.htmlContent,
    textContent: email.textContent ?? '',
    isActive: email.isActive,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave({
      ...formData,
      textContent: formData.textContent || undefined,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-info-bg border border-info/20 rounded-lg p-3">
        <p className="text-body-sm text-info">
          Available variables: {email.variables.map((v) => `{{${v}}}`).join(', ')}
        </p>
      </div>

      <Input
        label="Subject"
        placeholder="Email subject line..."
        value={formData.subject}
        onChange={(e) => setFormData((f) => ({ ...f, subject: e.target.value }))}
        required
      />

      <div>
        <label className="block text-label-sm font-medium text-fg mb-1.5">HTML Content</label>
        <textarea
          value={formData.htmlContent}
          onChange={(e) => setFormData((f) => ({ ...f, htmlContent: e.target.value }))}
          placeholder="Enter HTML email content..."
          className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none font-mono"
          rows={10}
          required
        />
      </div>

      <div>
        <label className="block text-label-sm font-medium text-fg mb-1.5">Plain Text Content (Optional)</label>
        <textarea
          value={formData.textContent}
          onChange={(e) => setFormData((f) => ({ ...f, textContent: e.target.value }))}
          placeholder="Enter plain text fallback..."
          className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none font-mono"
          rows={4}
        />
      </div>

      <div className="flex items-center">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.isActive}
            onChange={(e) => setFormData((f) => ({ ...f, isActive: e.target.checked }))}
            className="w-4 h-4 rounded border-border text-brand accent-brand focus:ring-2 focus:ring-brand/20"
          />
          <span className="text-label-sm text-fg">Active</span>
        </label>
      </div>

      <ModalFooter>
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="primary" type="submit" loading={isLoading}>
          Save Changes
        </Button>
      </ModalFooter>
    </form>
  )
}

// ============================================================================
// Announcements Tab
// ============================================================================

function AnnouncementsTab({ announcements }: { announcements: Announcement[] }) {
  const [showModal, setShowModal] = useState(false)
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null)

  const createAnnouncement = useCreateAnnouncement()
  const updateAnnouncement = useUpdateAnnouncement()
  const deleteAnnouncement = useDeleteAnnouncement()

  const handleSave = async (data: {
    title: string
    message: string
    type: Announcement['type']
    targetRoles: Announcement['targetRoles']
    startDate?: string
    endDate?: string
    isActive?: boolean
  }) => {
    if (editingAnnouncement) {
      await updateAnnouncement.mutateAsync({ id: editingAnnouncement.id, ...data })
    } else {
      await createAnnouncement.mutateAsync(data)
    }
    setShowModal(false)
    setEditingAnnouncement(null)
  }

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this announcement?')) {
      await deleteAnnouncement.mutateAsync(id)
    }
  }

  const handleToggleActive = async (announcement: Announcement) => {
    await updateAnnouncement.mutateAsync({
      id: announcement.id,
      isActive: !announcement.isActive,
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-body-sm text-fg-muted">
          Manage announcement banners displayed to users.
        </p>
        <Button
          variant="primary"
          onClick={() => {
            setEditingAnnouncement(null)
            setShowModal(true)
          }}
        >
          <PlusIcon className="w-4 h-4 mr-2" />
          New Announcement
        </Button>
      </div>

      <div className="space-y-3">
        {announcements.length === 0 ? (
          <div className="py-12 text-center">
            <MegaphoneIcon className="w-12 h-12 text-fg-muted mx-auto mb-3" />
            <p className="text-body-md text-fg-muted">No announcements</p>
          </div>
        ) : (
          announcements.map((announcement) => (
            <div
              key={announcement.id}
              className={`
                rounded-lg border p-4
                ${announcement.isActive
                  ? 'bg-surface-cream border-border-light'
                  : 'bg-surface-tertiary border-border-light opacity-60'
                }
              `}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-label-md text-fg font-medium">{announcement.title}</h3>
                    <Badge
                      variant={announcementTypeConfig[announcement.type].variant}
                      size="sm"
                    >
                      {announcementTypeConfig[announcement.type].label}
                    </Badge>
                    <Badge
                      variant={announcement.isActive ? 'success' : 'secondary'}
                      size="sm"
                      dot
                    >
                      {announcement.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <p className="text-body-sm text-fg-muted mb-2">{announcement.message}</p>
                  <div className="flex items-center gap-4 text-body-xs text-fg-disabled">
                    <span>Target: {announcement.targetRoles.join(', ')}</span>
                    {announcement.startDate && (
                      <span>From: {formatDate(new Date(announcement.startDate))}</span>
                    )}
                    {announcement.endDate && (
                      <span>Until: {formatDate(new Date(announcement.endDate))}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleActive(announcement)}
                  >
                    {announcement.isActive ? (
                      <EyeOffIcon className="w-4 h-4" />
                    ) : (
                      <EyeIcon className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingAnnouncement(announcement)
                      setShowModal(true)
                    }}
                  >
                    <EditIcon className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDelete(announcement.id)}
                  >
                    <TrashIcon className="w-4 h-4 text-error" />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Announcement Modal */}
      <AnnouncementModal
        isOpen={showModal}
        onClose={() => {
          setShowModal(false)
          setEditingAnnouncement(null)
        }}
        announcement={editingAnnouncement}
        onSave={handleSave}
        isLoading={createAnnouncement.isPending || updateAnnouncement.isPending}
      />
    </div>
  )
}

function AnnouncementModal({
  isOpen,
  onClose,
  announcement,
  onSave,
  isLoading,
}: {
  isOpen: boolean
  onClose: () => void
  announcement: Announcement | null
  onSave: (data: {
    title: string
    message: string
    type: Announcement['type']
    targetRoles: Announcement['targetRoles']
    startDate?: string
    endDate?: string
    isActive?: boolean
  }) => Promise<void>
  isLoading: boolean
}) {
  const [formData, setFormData] = useState({
    title: announcement?.title ?? '',
    message: announcement?.message ?? '',
    type: announcement?.type ?? 'info' as Announcement['type'],
    targetRoles: announcement?.targetRoles ?? ['student', 'university', 'sponsor'] as Announcement['targetRoles'],
    startDate: announcement?.startDate?.split('T')[0] ?? '',
    endDate: announcement?.endDate?.split('T')[0] ?? '',
    isActive: announcement?.isActive ?? true,
  })

  const allRoles: Announcement['targetRoles'][number][] = ['student', 'university', 'sponsor', 'admin']

  const toggleRole = (role: Announcement['targetRoles'][number]) => {
    setFormData((f) => ({
      ...f,
      targetRoles: f.targetRoles.includes(role)
        ? f.targetRoles.filter((r) => r !== role)
        : [...f.targetRoles, role],
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    await onSave({
      ...formData,
      startDate: formData.startDate || undefined,
      endDate: formData.endDate || undefined,
    })
  }

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={announcement ? 'Edit Announcement' : 'New Announcement'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Title"
          placeholder="Announcement title..."
          value={formData.title}
          onChange={(e) => setFormData((f) => ({ ...f, title: e.target.value }))}
          required
        />

        <div>
          <label className="block text-label-sm font-medium text-fg mb-1.5">Message</label>
          <textarea
            value={formData.message}
            onChange={(e) => setFormData((f) => ({ ...f, message: e.target.value }))}
            placeholder="Announcement message..."
            className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand resize-none"
            rows={3}
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-label-sm font-medium text-fg mb-1.5">Type</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData((f) => ({ ...f, type: e.target.value as Announcement['type'] }))}
              className="w-full px-3 py-2 bg-surface border border-border rounded-md text-body-sm text-fg focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
            >
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="success">Success</option>
              <option value="error">Error</option>
            </select>
          </div>

          <div className="flex items-center">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData((f) => ({ ...f, isActive: e.target.checked }))}
                className="w-4 h-4 rounded border-border text-brand accent-brand focus:ring-2 focus:ring-brand/20"
              />
              <span className="text-label-sm text-fg">Active</span>
            </label>
          </div>
        </div>

        <div>
          <label className="block text-label-sm font-medium text-fg mb-1.5">Target Roles</label>
          <div className="flex items-center gap-3">
            {allRoles.map((role) => (
              <label key={role} className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.targetRoles.includes(role)}
                  onChange={() => toggleRole(role)}
                  className="w-4 h-4 rounded border-border text-brand accent-brand focus:ring-2 focus:ring-brand/20"
                />
                <span className="text-body-sm text-fg capitalize">{role}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Start Date (Optional)"
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData((f) => ({ ...f, startDate: e.target.value }))}
          />
          <Input
            label="End Date (Optional)"
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData((f) => ({ ...f, endDate: e.target.value }))}
          />
        </div>

        <ModalFooter>
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" loading={isLoading}>
            {announcement ? 'Save Changes' : 'Create Announcement'}
          </Button>
        </ModalFooter>
      </form>
    </Modal>
  )
}

// ============================================================================
// Helper Functions
// ============================================================================

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

// ============================================================================
// Icons
// ============================================================================

function QuestionIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z" />
    </svg>
  )
}

function DocumentIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  )
}

function MailIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
    </svg>
  )
}

function MegaphoneIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 01-1.44-4.282m3.102.069a18.03 18.03 0 01-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 018.835 2.535M10.34 6.66a23.847 23.847 0 008.835-2.535m0 0A23.74 23.74 0 0018.795 3m.38 1.125a23.91 23.91 0 011.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 001.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 010 3.46" />
    </svg>
  )
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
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

function EditIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  )
}

function EyeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  )
}

function EyeOffIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  )
}
