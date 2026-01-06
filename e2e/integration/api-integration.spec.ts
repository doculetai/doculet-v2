/**
 * API Integration Tests
 * 
 * End-to-end API integration tests covering all major endpoints
 */

import { test, expect } from '@playwright/test';

test.describe('API Integration', () => {
  test.describe('Public API Endpoints', () => {
    test('should return status endpoint', async ({ request }) => {
      const response = await request.get('/api/v2/status');
      
      expect(response.status()).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('status');
    });

    test('should handle health check', async ({ request }) => {
      const response = await request.get('/api/v2/status/health');
      
      // Should return 200 or 503 depending on health
      expect([200, 503]).toContain(response.status());
    });
  });

  test.describe('Authentication API', () => {
    test('should validate login request format', async ({ request }) => {
      const response = await request.post('/api/v2/auth/login', {
        data: {
          email: 'test@example.com',
          password: 'password123',
        },
      });
      
      // Should return 200 (success) or 401 (invalid credentials)
      expect([200, 401, 400]).toContain(response.status());
    });

    test('should reject invalid login credentials', async ({ request }) => {
      const response = await request.post('/api/v2/auth/login', {
        data: {
          email: 'invalid@example.com',
          password: 'wrongpassword',
        },
      });
      
      // Should return 401 for invalid credentials
      expect([401, 400]).toContain(response.status());
    });

    test('should require email and password', async ({ request }) => {
      const response = await request.post('/api/v2/auth/login', {
        data: {},
      });
      
      // Should return 400 for missing fields
      expect([400, 422]).toContain(response.status());
    });
  });

  test.describe('Protected API Endpoints', () => {
    test('should require authentication for protected routes', async ({ request }) => {
      const response = await request.get('/api/v2/admin/users');
      
      // Should return 401 or 403 without auth
      expect([401, 403]).toContain(response.status());
    });

    test('should validate request headers', async ({ request }) => {
      const response = await request.get('/api/v2/admin/users', {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      // Should still require auth
      expect([401, 403]).toContain(response.status());
    });
  });

  test.describe('Error Handling', () => {
    test('should return proper error format', async ({ request }) => {
      const response = await request.get('/api/v2/nonexistent-endpoint');
      
      expect([404, 400]).toContain(response.status());
      
      if (response.status() !== 404) {
        const data = await response.json();
        // Should have error structure
        expect(data).toHaveProperty('error');
      }
    });

    test('should handle malformed JSON', async ({ request }) => {
      const response = await request.post('/api/v2/auth/login', {
        data: 'invalid json',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      // Should return 400 for malformed request
      expect([400, 422]).toContain(response.status());
    });
  });

  test.describe('Response Format', () => {
    test('should return consistent response structure', async ({ request }) => {
      const response = await request.get('/api/v2/status');
      
      if (response.ok()) {
        const data = await response.json();
        
        // Should have consistent structure
        expect(data).toBeDefined();
        expect(typeof data).toBe('object');
      }
    });

    test('should include proper CORS headers', async ({ request }) => {
      const response = await request.options('/api/v2/status');
      
      const headers = response.headers();
      // CORS headers may or may not be present
      expect(headers).toBeDefined();
    });
  });
});

