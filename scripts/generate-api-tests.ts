/**
 * Script to generate test files for all API routes
 * 
 * This script scans the API routes directory and generates test files
 * for routes that don't have tests yet.
 */

import { readdir, stat, writeFile, readFile } from 'fs/promises'
import { join, dirname, basename, relative } from 'path'

const API_DIR = 'src/app/api/v2'
const TEST_SUFFIX = '.test.ts'

interface RouteInfo {
  path: string
  methods: string[]
  hasTest: boolean
}

async function findRouteFiles(dir: string, basePath: string = ''): Promise<RouteInfo[]> {
  const routes: RouteInfo[] = []
  const entries = await readdir(dir, { withFileTypes: true })

  for (const entry of entries) {
    const fullPath = join(dir, entry.name)
    const relativePath = join(basePath, entry.name)

    if (entry.isDirectory()) {
      // Skip test directories and shared directories
      if (entry.name === '__tests__' || entry.name === '_shared') {
        continue
      }
      // Recursively search subdirectories
      const subRoutes = await findRouteFiles(fullPath, relativePath)
      routes.push(...subRoutes)
    } else if (entry.name === 'route.ts') {
      // Found a route file
      const routeContent = await readFile(fullPath, 'utf-8')
      const methods = extractMethods(routeContent)
      
      // Check if test file exists
      const testDir = join(dir, '__tests__')
      const testFile = join(testDir, 'route.test.ts')
      let hasTest = false
      
      try {
        await stat(testFile)
        hasTest = true
      } catch {
        hasTest = false
      }

      routes.push({
        path: relativePath,
        methods,
        hasTest,
      })
    }
  }

  return routes
}

function extractMethods(content: string): string[] {
  const methods: string[] = []
  if (content.includes('export async function GET')) methods.push('GET')
  if (content.includes('export async function POST')) methods.push('POST')
  if (content.includes('export async function PUT')) methods.push('PUT')
  if (content.includes('export async function PATCH')) methods.push('PATCH')
  if (content.includes('export async function DELETE')) methods.push('DELETE')
  return methods
}

function generateTestFile(route: RouteInfo): string {
  const routePath = route.path.replace('/route.ts', '')
  const routeName = routePath.split('/').pop() || 'route'
  const testPath = routePath.replace(API_DIR, '').replace(/^\//, '')
  const importPath = `../route`
  
  const routeDir = dirname(join(API_DIR, route.path));
  const testDir = join(routeDir, '__tests__');
  const testUtilsPath = join(API_DIR, '__tests__/test-utils');
  const testUtilsImportPath = relative(testDir, testUtilsPath).replace(/\\/g, '/').replace('.ts', '');
  
  const methods = route.methods.length > 0 ? route.methods : ['GET', 'POST']
  const hasGet = methods.includes('GET')
  const hasPost = methods.includes('POST')
  const hasPut = methods.includes('PUT')
  const hasDelete = methods.includes('DELETE')

  return `/**
 * ${routeName} API Route Tests
 *
 * Tests for ${testPath}
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { NextRequest } from 'next/server'
${hasGet ? `import { GET } from '${importPath}'` : ''}
${hasPost ? `import { POST } from '${importPath}'` : ''}
${hasPut ? `import { PUT } from '${importPath}'` : ''}
${hasDelete ? `import { DELETE } from '${importPath}'` : ''}
import { getMediator } from '@/application/mediator-instance'
import { createOkResult } from '${testUtilsImportPath}'

// Mock the mediator
vi.mock('@/application/mediator-instance', () => ({
  getMediator: vi.fn(),
}))

// Mock auth
vi.mock('@/app/api/v2/_shared/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/app/api/v2/_shared/auth')>()
  return {
    ...actual,
    requireAuth: vi.fn(async () => ({
      id: 'user-123',
      email: 'test@example.com',
      role: 'student',
      authId: 'auth-123',
      emailVerified: true,
    })),
    requireRole: vi.fn(async () => ({
      id: 'user-123',
      email: 'test@example.com',
      role: 'admin',
      authId: 'auth-123',
      emailVerified: true,
    })),
  }
})

describe('${routeName} API Routes', () => {
  const mockMediator = {
    send: vi.fn(),
    query: vi.fn(),
  }

  beforeEach(() => {
    mockMediator.send.mockReset()
    mockMediator.query.mockReset()
    vi.mocked(getMediator).mockResolvedValue(mockMediator as any)
  })

${hasGet ? `  describe('GET /api/v2/${testPath}', () => {
    it('should handle GET request successfully', async () => {
      mockMediator.query.mockResolvedValue(
        createOkResult({
          items: [],
          total: 0,
          hasMore: false,
        })
      )

      const req = new NextRequest(\`http://localhost:3000/api/v2/${testPath}\`, {
        method: 'GET',
      })

      const response = await GET(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
    })
  })` : ''}

${hasPost ? `  describe('POST /api/v2/${testPath}', () => {
    it('should handle POST request successfully', async () => {
      const requestBody = {
        // Add required fields based on route schema
      }

      mockMediator.send.mockResolvedValue(createOkResult('id-123'))

      const req = new NextRequest(\`http://localhost:3000/api/v2/${testPath}\`, {
        method: 'POST',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)
      const json = await response.json()

      expect(response.status).toBe(201)
      expect(json.success).toBe(true)
    })

    it('should return 400 for invalid request body', async () => {
      const req = new NextRequest(\`http://localhost:3000/api/v2/${testPath}\`, {
        method: 'POST',
        body: JSON.stringify({}),
        headers: { 'content-type': 'application/json' },
      })

      const response = await POST(req)

      expect(response.status).toBe(400)
    })
  })` : ''}

${hasPut ? `  describe('PUT /api/v2/${testPath}', () => {
    it('should handle PUT request successfully', async () => {
      const requestBody = {
        // Add required fields
      }

      mockMediator.send.mockResolvedValue(createOkResult('id-123'))

      const req = new NextRequest(\`http://localhost:3000/api/v2/${testPath}\`, {
        method: 'PUT',
        body: JSON.stringify(requestBody),
        headers: { 'content-type': 'application/json' },
      })

      const response = await PUT(req)
      const json = await response.json()

      expect(response.status).toBe(200)
      expect(json.success).toBe(true)
    })
  })` : ''}

${hasDelete ? `  describe('DELETE /api/v2/${testPath}', () => {
    it('should handle DELETE request successfully', async () => {
      mockMediator.send.mockResolvedValue(createOkResult(undefined))

      const req = new NextRequest(\`http://localhost:3000/api/v2/${testPath}\`, {
        method: 'DELETE',
      })

      const response = await DELETE(req)

      expect([200, 204]).toContain(response.status)
    })
  })` : ''}
})
`
}

async function main() {
  try {
    const routes = await findRouteFiles(API_DIR)
    
    console.log(`Found ${routes.length} route files`)
    console.log(`Routes without tests: ${routes.filter(r => !r.hasTest).length}`)
    
    // Generate test files for routes without tests
    for (const route of routes) {
      if (!route.hasTest) {
        const routeDir = join(API_DIR, route.path.replace('/route.ts', ''))
        const testDir = join(routeDir, '__tests__')
        const testFile = join(testDir, 'route.test.ts')
        
        // Create test directory if it doesn't exist
        try {
          await stat(testDir)
        } catch {
          const { mkdir } = await import('fs/promises')
          await mkdir(testDir, { recursive: true })
        }
        
        const testContent = generateTestFile(route)
        await writeFile(testFile, testContent)
        console.log(`Generated: ${testFile}`)
      }
    }
    
    console.log('Done!')
  } catch (error) {
    console.error('Error:', error)
    process.exit(1)
  }
}

main()

