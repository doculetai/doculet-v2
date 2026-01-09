/**
 * Document Hooks Unit Tests
 *
 * Tests for document operations using React Query and application DTOs.
 */

import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  useDocuments,
  useDocument,
  useUploadDocument,
  documentKeys,
} from '../documents'
import { ReactNode } from 'react'
import type { DocumentDTO, DocumentSummaryDTO } from '@/application/dto'

// Mock fetch
const mockFetch = vi.fn()
global.fetch = mockFetch

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  Wrapper.displayName = 'TestWrapper'
  return Wrapper
}

describe('Document Hooks', () => {
  beforeEach(() => {
    mockFetch.mockReset()
  })

  describe('documentKeys', () => {
    it('should generate correct query keys', () => {
      expect(documentKeys.all()).toContain('documents')
      expect(documentKeys.detail('doc-123')).toContain('doc-123')
      expect(documentKeys.list({ type: 'transcript' })).toContain('list')
    })
  })

  describe('useDocuments', () => {
    it('should fetch documents list successfully', async () => {
      const mockDocuments: DocumentSummaryDTO[] = [
        {
          id: 'doc-1',
          name: 'Transcript.pdf',
          type: 'transcript',
          status: 'verified',
          statusLabel: 'Verified',
          statusColor: 'green',
          createdAt: '2024-01-01T00:00:00Z',
          size: 1024,
          mimeType: 'application/pdf',
        },
      ]

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            items: mockDocuments,
            total: 1,
            page: 1,
            limit: 10,
            hasMore: false,
          },
        }),
      })

      const { result } = renderHook(() => useDocuments(), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      expect(result.current.data?.items).toHaveLength(1)
      expect(result.current.data?.items[0].type).toBe('transcript')
    })

    it('should apply filters correctly', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { items: [], total: 0, page: 1, limit: 10, hasMore: false },
        }),
      })

      renderHook(() => useDocuments({ type: 'transcript', status: 'verified' }), {
        wrapper: createWrapper(),
      })

      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('type=transcript'),
          expect.any(Object)
        )
      })
    })
  })

  describe('useDocument', () => {
    it('should fetch single document by ID', async () => {
      const mockDocument: DocumentDTO = {
        id: 'doc-1',
        userId: 'user-1',
        name: 'Transcript.pdf',
        type: 'transcript',
        status: 'verified',
        statusLabel: 'Verified',
        statusColor: 'green',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        size: 1024,
        mimeType: 'application/pdf',
        description: null,
        fileUrl: '/files/doc-1',
        thumbnailUrl: null,
        isShared: false,
        shareLinks: [],
        versions: [],
        extractedData: null,
        analysisStatus: 'completed',
      }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockDocument }),
      })

      const { result } = renderHook(() => useDocument('doc-1'), {
        wrapper: createWrapper(),
      })

      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      expect(result.current.data?.id).toBe('doc-1')
    })

    it('should not fetch when documentId is empty', () => {
      renderHook(() => useDocument(''), {
        wrapper: createWrapper(),
      })

      expect(mockFetch).not.toHaveBeenCalled()
    })
  })

  describe('useUploadDocument', () => {
    it('should upload document successfully', async () => {
      const mockResult = { id: 'new-doc-123' }

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: mockResult }),
      })

      const { result } = renderHook(() => useUploadDocument(), {
        wrapper: createWrapper(),
      })

      const formData = new FormData()
      formData.append('file', new Blob(['test']), 'test.pdf')
      formData.append('type', 'transcript')

      result.current.mutate(formData)

      await waitFor(() => expect(result.current.isSuccess).toBe(true))

      expect(result.current.data?.id).toBe('new-doc-123')
    })
  })
})
