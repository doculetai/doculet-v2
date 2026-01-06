'use client'

/**
 * Partner Sandbox/Playground Page
 *
 * API sandbox and testing environment for partners with:
 * - Endpoint selector dropdown (grouped by resource)
 * - Method badge (GET/POST/PUT/DELETE)
 * - Headers section with Authorization auto-filled
 * - Request body editor (JSON with syntax highlighting)
 * - Pre-built example payloads per endpoint
 * - Send Request button
 * - Response viewer (status, headers, body, time)
 * - Request history (last 10)
 */

import { useState, useMemo, useCallback } from 'react'
import { Button, Card, CardHeader, CardContent, Badge, Input } from '@/interface/components/ui'
import { useToast } from '@/interface/components/ui'
import {
  Play,
  Copy,
  CheckCircle2,
  AlertCircle,
  Clock,
  ChevronDown,
  ChevronRight,
  Trash2,
  History,
  Key,
  Code,
  Send,
  RefreshCw,
  FileJson,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSandboxTest, usePartnerApiKeys } from '@/interface/api/hooks'
import type { SandboxTestRequest, SandboxTestResponse } from '@/interface/api/hooks'
import { formatDistanceToNow } from 'date-fns'

// ============================================================================
// Types
// ============================================================================

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

interface EndpointConfig {
  path: string
  method: HttpMethod
  description: string
  examplePayload?: Record<string, unknown>
}

interface EndpointGroup {
  name: string
  endpoints: EndpointConfig[]
}

interface RequestHistoryItem {
  id: string
  endpoint: string
  method: HttpMethod
  status: number
  responseTime: number
  timestamp: Date
  requestBody?: unknown
  responseBody?: unknown
}

// ============================================================================
// Endpoint Configuration
// ============================================================================

const endpointGroups: EndpointGroup[] = [
  {
    name: 'Verifications',
    endpoints: [
      {
        path: '/api/v2/verifications',
        method: 'POST',
        description: 'Create a new verification request',
        examplePayload: {
          document_id: 'doc_123abc',
          verification_type: 'bank_statement',
          callback_url: 'https://your-app.com/webhooks/verification',
        },
      },
      {
        path: '/api/v2/verifications/{id}',
        method: 'GET',
        description: 'Get verification status and details',
      },
    ],
  },
  {
    name: 'Documents',
    endpoints: [
      {
        path: '/api/v2/documents',
        method: 'POST',
        description: 'Upload a new document',
        examplePayload: {
          type: 'bank_statement',
          file_url: 'https://storage.example.com/document.pdf',
          metadata: {
            student_id: 'student_456',
            university: 'MIT',
          },
        },
      },
      {
        path: '/api/v2/documents/{id}',
        method: 'GET',
        description: 'Get document details',
      },
      {
        path: '/api/v2/documents',
        method: 'GET',
        description: 'List all documents',
      },
    ],
  },
  {
    name: 'Identity',
    endpoints: [
      {
        path: '/api/v2/identity/verify-bvn',
        method: 'POST',
        description: 'Verify a Bank Verification Number (BVN)',
        examplePayload: {
          bvn: '12345678901',
          first_name: 'John',
          last_name: 'Doe',
          date_of_birth: '1990-01-15',
        },
      },
      {
        path: '/api/v2/identity/verify-nin',
        method: 'POST',
        description: 'Verify a National Identification Number (NIN)',
        examplePayload: {
          nin: '12345678901',
          first_name: 'John',
          last_name: 'Doe',
        },
      },
      {
        path: '/api/v2/identity/liveness',
        method: 'POST',
        description: 'Perform liveness check',
        examplePayload: {
          image_url: 'https://storage.example.com/selfie.jpg',
          session_id: 'session_789',
        },
      },
      {
        path: '/api/v2/identity/face-match',
        method: 'POST',
        description: 'Match face against ID photo',
        examplePayload: {
          selfie_url: 'https://storage.example.com/selfie.jpg',
          document_url: 'https://storage.example.com/id.jpg',
        },
      },
    ],
  },
  {
    name: 'Webhooks',
    endpoints: [
      {
        path: '/api/v2/partner/webhooks',
        method: 'GET',
        description: 'List all configured webhooks',
      },
      {
        path: '/api/v2/partner/webhooks',
        method: 'POST',
        description: 'Create a new webhook',
        examplePayload: {
          url: 'https://your-app.com/webhooks',
          events: ['verification.completed', 'document.verified'],
        },
      },
    ],
  },
]

// ============================================================================
// Method Badge Colors
// ============================================================================

const methodColors: Record<HttpMethod, string> = {
  GET: 'bg-status-success-subtle text-status-success border-status-success/20',
  POST: 'bg-brand-primary-subtle text-brand border-brand/20',
  PUT: 'bg-status-warning-subtle text-status-warning border-status-warning/20',
  PATCH: 'bg-status-warning-subtle text-status-warning border-status-warning/20',
  DELETE: 'bg-status-error-subtle text-status-error border-status-error/20',
}

// ============================================================================
// Main Component
// ============================================================================

export default function PartnerSandboxPage() {
  // Get default endpoint from first group
  const defaultEndpoint: EndpointConfig = endpointGroups[0]?.endpoints[0] ?? {
    path: '/api/v2/verifications',
    method: 'POST' as const,
    description: 'Create verification',
  }
  const [selectedEndpoint, setSelectedEndpoint] = useState<EndpointConfig>(defaultEndpoint)
  const [requestBody, setRequestBody] = useState<string>(
    defaultEndpoint?.examplePayload ? JSON.stringify(defaultEndpoint.examplePayload, null, 2) : ''
  )
  const [pathParams, setPathParams] = useState<Record<string, string>>({})
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [customHeaders, _setCustomHeaders] = useState<Record<string, string>>({})
  const [showHeaders, setShowHeaders] = useState(false)
  const [showResponseHeaders, setShowResponseHeaders] = useState(false)
  const [testResponse, setTestResponse] = useState<SandboxTestResponse | null>(null)
  const [testError, setTestError] = useState<string | null>(null)
  const [requestHistory, setRequestHistory] = useState<RequestHistoryItem[]>([])

  const toast = useToast()
  const sandboxTest = useSandboxTest()
  const { data: apiKeysData } = usePartnerApiKeys()

  // Get sandbox API key if available
  const sandboxKey = useMemo(() => {
    const key = apiKeysData?.keys.find(k => k.environment === 'sandbox' && k.status === 'active')
    return key?.maskedKey || 'sk_sandbox_your_key_here'
  }, [apiKeysData])

  // Build final endpoint path with path params
  const finalEndpointPath = useMemo(() => {
    let path = selectedEndpoint.path
    Object.entries(pathParams).forEach(([key, value]) => {
      path = path.replace(`{${key}}`, value || `{${key}}`)
    })
    return path
  }, [selectedEndpoint.path, pathParams])

  // Check if endpoint has path parameters
  const pathParamMatches = selectedEndpoint.path.match(/\{(\w+)\}/g)
  const hasPathParams = pathParamMatches && pathParamMatches.length > 0

  // Handle endpoint selection
  const handleEndpointSelect = (endpoint: EndpointConfig) => {
    setSelectedEndpoint(endpoint)
    setRequestBody(endpoint.examplePayload ? JSON.stringify(endpoint.examplePayload, null, 2) : '')
    setPathParams({})
    setTestResponse(null)
    setTestError(null)
  }

  // Handle test request
  const handleTestRequest = useCallback(async () => {
    try {
      setTestError(null)
      setTestResponse(null)

      // Parse request body for POST/PUT/PATCH
      let parsedBody: unknown = undefined
      if (['POST', 'PUT', 'PATCH'].includes(selectedEndpoint.method) && requestBody.trim()) {
        try {
          parsedBody = JSON.parse(requestBody)
        } catch {
          toast.error('Invalid JSON in request body')
          return
        }
      }

      const request: SandboxTestRequest = {
        endpoint: finalEndpointPath,
        method: selectedEndpoint.method,
        headers: {
          Authorization: `Bearer ${sandboxKey}`,
          ...customHeaders,
        },
        body: parsedBody,
      }

      const response = await sandboxTest.mutateAsync(request)
      setTestResponse(response)

      // Add to history
      const historyItem: RequestHistoryItem = {
        id: Date.now().toString(),
        endpoint: finalEndpointPath,
        method: selectedEndpoint.method,
        status: response.status,
        responseTime: response.responseTime,
        timestamp: new Date(),
        requestBody: parsedBody,
        responseBody: response.body,
      }
      setRequestHistory(prev => [historyItem, ...prev].slice(0, 10))

      if (response.status >= 200 && response.status < 300) {
        toast.success('Request successful')
      } else {
        toast.error(`Request failed with status ${response.status}`)
      }
    } catch (error) {
      console.error('Test request failed:', error)
      setTestError(error instanceof Error ? error.message : 'Request failed')
      toast.error('Failed to send request')
    }
  }, [selectedEndpoint, finalEndpointPath, requestBody, sandboxKey, customHeaders, sandboxTest, toast])

  // Copy to clipboard
  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text)
    toast.success(`${label} copied to clipboard`)
  }

  // Load from history
  const loadFromHistory = (item: RequestHistoryItem) => {
    const endpoint = endpointGroups
      .flatMap(g => g.endpoints)
      .find(e => e.method === item.method && (e.path === item.endpoint || e.path.includes('{id}')))

    if (endpoint) {
      setSelectedEndpoint(endpoint)
      setRequestBody(item.requestBody ? JSON.stringify(item.requestBody, null, 2) : '')
    }
  }

  // Clear history
  const clearHistory = () => {
    setRequestHistory([])
    toast.success('History cleared')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-heading-xl font-semibold text-fg mb-1">API Sandbox</h1>
        <p className="text-body-md text-fg-muted">
          Test API endpoints in a safe sandbox environment
        </p>
      </div>

      {/* Sandbox Info */}
      <Card className="bg-brand-primary-subtle border-brand-primary/20">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Code className="w-5 h-5 text-brand flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-fg mb-1">Sandbox Environment</h3>
              <p className="text-body-sm text-fg-muted mb-3">
                All requests are made in sandbox mode. Use your sandbox API key for testing.
                No real data will be affected and no charges will apply.
              </p>
              <div className="flex items-center gap-2">
                <Badge variant="success" dot pulse>Sandbox Mode Active</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Endpoint Selector & Request */}
        <div className="lg:col-span-2 space-y-6">
          {/* Endpoint Selector */}
          <Card>
            <CardHeader>
              <h2 className="text-heading-md font-semibold text-fg">Select Endpoint</h2>
              <p className="text-body-sm text-fg-muted">Choose an API endpoint to test</p>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {endpointGroups.map((group) => (
                  <div key={group.name}>
                    <h3 className="text-body-sm font-medium text-fg-muted mb-2">{group.name}</h3>
                    <div className="space-y-2">
                      {group.endpoints.map((endpoint) => (
                        <button
                          key={`${endpoint.method}-${endpoint.path}`}
                          onClick={() => handleEndpointSelect(endpoint)}
                          className={cn(
                            'w-full flex items-center gap-3 p-3 rounded-lg border transition-colors text-left',
                            selectedEndpoint.path === endpoint.path && selectedEndpoint.method === endpoint.method
                              ? 'border-brand bg-brand-primary-subtle'
                              : 'border-border-light hover:border-border hover:bg-surface-hover'
                          )}
                        >
                          <span className={cn(
                            'px-2 py-1 text-body-xs font-mono font-semibold rounded border',
                            methodColors[endpoint.method]
                          )}>
                            {endpoint.method}
                          </span>
                          <div className="flex-1 min-w-0">
                            <code className="text-body-sm font-mono text-fg truncate block">
                              {endpoint.path}
                            </code>
                            <p className="text-body-xs text-fg-muted truncate">
                              {endpoint.description}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Request Builder */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-heading-md font-semibold text-fg">Request</h2>
                  <p className="text-body-sm text-fg-muted">Configure and send your request</p>
                </div>
                <Button
                  onClick={handleTestRequest}
                  disabled={sandboxTest.isPending}
                  className="flex items-center gap-2"
                >
                  {sandboxTest.isPending ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  {sandboxTest.isPending ? 'Sending...' : 'Send Request'}
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Endpoint URL */}
              <div>
                <label className="block text-body-sm font-medium text-fg mb-2">Endpoint</label>
                <div className="flex items-center gap-2 p-3 bg-surface-tertiary rounded-lg">
                  <span className={cn(
                    'px-2 py-1 text-body-xs font-mono font-semibold rounded border',
                    methodColors[selectedEndpoint.method]
                  )}>
                    {selectedEndpoint.method}
                  </span>
                  <code className="text-body-sm font-mono text-fg flex-1 truncate">
                    {finalEndpointPath}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => copyToClipboard(finalEndpointPath, 'Endpoint')}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>

              {/* Path Parameters */}
              {hasPathParams && (
                <div>
                  <label className="block text-body-sm font-medium text-fg mb-2">Path Parameters</label>
                  <div className="space-y-2">
                    {pathParamMatches?.map((match) => {
                      const paramName = match.slice(1, -1)
                      return (
                        <div key={paramName} className="flex items-center gap-2">
                          <code className="text-body-sm font-mono text-fg-muted w-24">{paramName}</code>
                          <Input
                            value={pathParams[paramName] || ''}
                            onChange={(e) => setPathParams(prev => ({ ...prev, [paramName]: e.target.value }))}
                            placeholder={`Enter ${paramName}`}
                            className="font-mono"
                          />
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Headers */}
              <div>
                <button
                  onClick={() => setShowHeaders(!showHeaders)}
                  className="flex items-center gap-2 text-body-sm font-medium text-fg mb-2"
                >
                  {showHeaders ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  Headers
                </button>
                {showHeaders && (
                  <div className="space-y-2 p-3 bg-surface-tertiary rounded-lg">
                    <div className="flex items-center gap-2">
                      <code className="text-body-xs font-mono text-fg-muted w-32">Authorization</code>
                      <div className="flex-1 flex items-center gap-2">
                        <code className="text-body-xs font-mono text-fg truncate">
                          Bearer {sandboxKey}
                        </code>
                        <Badge variant="secondary" size="sm">Auto</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <code className="text-body-xs font-mono text-fg-muted w-32">Content-Type</code>
                      <code className="text-body-xs font-mono text-fg">application/json</code>
                    </div>
                  </div>
                )}
              </div>

              {/* Request Body */}
              {['POST', 'PUT', 'PATCH'].includes(selectedEndpoint.method) && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-body-sm font-medium text-fg">Request Body</label>
                    {selectedEndpoint.examplePayload && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setRequestBody(JSON.stringify(selectedEndpoint.examplePayload, null, 2))}
                        className="flex items-center gap-1"
                      >
                        <FileJson className="w-4 h-4" />
                        Load Example
                      </Button>
                    )}
                  </div>
                  <textarea
                    value={requestBody}
                    onChange={(e) => setRequestBody(e.target.value)}
                    className="w-full h-48 px-3 py-2 rounded-lg border border-border-light bg-surface text-fg font-mono text-body-sm focus:outline-none focus:ring-2 focus:ring-brand/20 focus:border-brand"
                    placeholder='{\n  "key": "value"\n}'
                    spellCheck={false}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Response */}
          <Card>
            <CardHeader>
              <h2 className="text-heading-md font-semibold text-fg">Response</h2>
              {testResponse && (
                <div className="flex items-center gap-3 mt-2">
                  <Badge
                    variant={testResponse.status >= 200 && testResponse.status < 300 ? 'success' : 'danger'}
                  >
                    {testResponse.status}
                  </Badge>
                  <span className="text-body-sm text-fg-muted flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {testResponse.responseTime}ms
                  </span>
                </div>
              )}
            </CardHeader>
            <CardContent>
              {testError && (
                <div className="p-4 bg-status-error-subtle border border-status-error/20 rounded-lg mb-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-status-error flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-fg">Error</p>
                      <p className="text-body-sm text-fg-muted">{testError}</p>
                    </div>
                  </div>
                </div>
              )}

              {testResponse ? (
                <div className="space-y-4">
                  {/* Response Headers */}
                  <div>
                    <button
                      onClick={() => setShowResponseHeaders(!showResponseHeaders)}
                      className="flex items-center gap-2 text-body-sm font-medium text-fg mb-2"
                    >
                      {showResponseHeaders ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      Response Headers
                    </button>
                    {showResponseHeaders && (
                      <div className="p-3 bg-surface-tertiary rounded-lg text-body-xs font-mono overflow-x-auto">
                        {Object.entries(testResponse.headers).map(([key, value]) => (
                          <div key={key} className="flex gap-2">
                            <span className="text-fg-muted">{key}:</span>
                            <span className="text-fg">{value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Response Body */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-body-sm font-medium text-fg">Response Body</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(JSON.stringify(testResponse.body, null, 2), 'Response')}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                    <pre className="p-4 bg-surface-tertiary rounded-lg overflow-x-auto text-body-sm font-mono text-fg max-h-96">
                      {JSON.stringify(testResponse.body, null, 2)}
                    </pre>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-fg-muted">
                  <Play className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Send a request to see the response here</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: History & Info */}
        <div className="space-y-6">
          {/* API Key Info */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Key className="w-4 h-4 text-brand" />
                <h2 className="text-heading-sm font-semibold text-fg">Sandbox API Key</h2>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 p-2 bg-surface-tertiary rounded-lg">
                <code className="text-body-xs font-mono text-fg-muted flex-1 truncate">
                  {sandboxKey}
                </code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => copyToClipboard(sandboxKey, 'API Key')}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
              <p className="text-body-xs text-fg-muted mt-2">
                This key is auto-populated in the Authorization header.
              </p>
            </CardContent>
          </Card>

          {/* Request History */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-brand" />
                  <h2 className="text-heading-sm font-semibold text-fg">Request History</h2>
                </div>
                {requestHistory.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearHistory}
                    className="text-fg-muted"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {requestHistory.length === 0 ? (
                <div className="py-8 text-center text-fg-muted">
                  <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p className="text-body-sm">No requests yet</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {requestHistory.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => loadFromHistory(item)}
                      className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-surface-hover transition-colors text-left"
                    >
                      <div className={cn(
                        'w-6 h-6 rounded flex items-center justify-center',
                        item.status >= 200 && item.status < 300
                          ? 'bg-status-success-subtle'
                          : 'bg-status-error-subtle'
                      )}>
                        {item.status >= 200 && item.status < 300 ? (
                          <CheckCircle2 className="w-3 h-3 text-status-success" />
                        ) : (
                          <AlertCircle className="w-3 h-3 text-status-error" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className={cn(
                            'text-body-xs font-mono font-medium',
                            methodColors[item.method].includes('success') ? 'text-status-success' :
                            methodColors[item.method].includes('brand') ? 'text-brand' :
                            methodColors[item.method].includes('warning') ? 'text-status-warning' :
                            'text-status-error'
                          )}>
                            {item.method}
                          </span>
                          <code className="text-body-xs font-mono text-fg truncate">
                            {item.endpoint.replace('/api/v2/', '')}
                          </code>
                        </div>
                        <p className="text-body-xs text-fg-muted">
                          {formatDistanceToNow(item.timestamp, { addSuffix: true })} - {item.responseTime}ms
                        </p>
                      </div>
                      <Badge
                        variant={item.status >= 200 && item.status < 300 ? 'success' : 'danger'}
                        size="sm"
                      >
                        {item.status}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Tips */}
          <Card>
            <CardHeader>
              <h2 className="text-heading-sm font-semibold text-fg">Quick Tips</h2>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-body-sm text-fg-muted">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-status-success flex-shrink-0 mt-0.5" />
                  <span>All sandbox requests are isolated from production</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-status-success flex-shrink-0 mt-0.5" />
                  <span>Use example payloads to get started quickly</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-status-success flex-shrink-0 mt-0.5" />
                  <span>Response history is saved locally for reference</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-status-success flex-shrink-0 mt-0.5" />
                  <span>Click any history item to reload that request</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
