'use client'

/**
 * Document Compare Page
 *
 * Side-by-side document comparison tool for 2-4 documents.
 */

import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button, Card, CardHeader, CardContent } from '@/interface/components/ui'
import { useDocuments } from '@/lib/react-query/hooks/documents'
import { FileText, ArrowLeft } from 'lucide-react'
import { EmptyState } from '@/interface/components/student'

export default function DocumentComparePage() {
  const searchParams = useSearchParams()
  const router = useRouter()

  // Get document IDs from query params
  const idsParam = searchParams.get('ids')
  const documentIds = idsParam ? idsParam.split(',').filter(Boolean) : []

  // Fetch documents
  const { data: documentsData, isLoading } = useDocuments({}, 1, 100)
  const allDocuments = documentsData?.items ?? []
  const selectedDocuments = allDocuments.filter((doc) => documentIds.includes(doc.id))

  // Validation
  if (documentIds.length < 2) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/student/documents">
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Documents
            </Button>
          </Link>
        </div>
        <EmptyState
          variant="generic"
          title="No documents selected"
          description="Please select 2-4 documents from the documents page to compare."
          actionLabel="Go to Documents"
          onAction={() => router.push('/student/documents')}
        />
      </div>
    )
  }

  if (documentIds.length > 4) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/student/documents">
            <Button variant="outline" size="sm" className="flex items-center gap-2">
              <ArrowLeft className="w-4 h-4" />
              Back to Documents
            </Button>
          </Link>
        </div>
        <EmptyState
          variant="generic"
          title="Too many documents"
          description="You can compare a maximum of 4 documents at once. Please select 2-4 documents."
          actionLabel="Go to Documents"
          onAction={() => router.push('/student/documents')}
        />
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-surface-tertiary rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(documentIds.length)].map((_, i) => (
            <div key={i} className="h-64 bg-surface-tertiary rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-heading-xl font-semibold text-fg mb-1">Compare Documents</h1>
          <p className="text-body-md text-fg-muted">
            Comparing {selectedDocuments.length} documents side-by-side
          </p>
        </div>
        <Link href="/student/documents">
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            <ArrowLeft className="w-4 h-4" />
            Back to Documents
          </Button>
        </Link>
      </div>

      {/* Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {selectedDocuments.map((doc) => (
          <Card key={doc.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-brand-primary-subtle flex items-center justify-center">
                    <FileText className="w-5 h-5 text-brand" />
                  </div>
                  <div>
                    <h3 className="font-medium text-fg">{doc.fileName}</h3>
                    <p className="text-body-sm text-fg-muted">{doc.documentType}</p>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div>
                  <span className="text-body-xs text-fg-muted">Status</span>
                  <p className="text-body-sm font-medium text-fg capitalize">{doc.status}</p>
                </div>
                {/* Trust score would come from verification, not document directly */}
                <div>
                  <span className="text-body-xs text-fg-muted">Uploaded</span>
                  <p className="text-body-sm font-medium text-fg">
                    {new Date(doc.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Comparison Summary */}
      <Card>
        <CardHeader>
          <h2 className="text-heading-md font-semibold text-fg">Comparison Summary</h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-body-xs text-fg-muted">Documents Compared</span>
                <p className="text-heading-md font-semibold text-fg">{selectedDocuments.length}</p>
              </div>
              <div>
                <span className="text-body-xs text-fg-muted">Average Trust Score</span>
                <p className="text-heading-md font-semibold text-fg">
                  {selectedDocuments.length > 0
                    ? 'N/A'
                    : 0}
                  /100
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

