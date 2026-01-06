#!/usr/bin/env tsx
/* eslint-disable no-console */
/**
 * KV Connection Test Script
 *
 * Tests the connection to Vercel KV (Upstash Redis) and verifies
 * all operations used by the application.
 */

import { config } from 'dotenv'
import { resolve } from 'path'

// Load environment variables
config({ path: resolve(process.cwd(), '.env.local') })

import { getKVClient } from '../src/infrastructure/cache/vercel-kv'
import { getRateLimiter, RATE_LIMITS } from '../src/infrastructure/security/rate-limiter'

interface TestResult {
  name: string
  passed: boolean
  error?: string
  duration?: number
  details?: unknown
}

const results: TestResult[] = []

function logSuccess(message: string) {
  console.log(`  ✅ ${message}`)
}

function logError(message: string) {
  console.log(`  ❌ ${message}`)
}

function logWarning(message: string) {
  console.log(`  ⚠️  ${message}`)
}

async function runTest(
  name: string,
  testFn: () => Promise<unknown>
): Promise<TestResult> {
  const start = Date.now()
  try {
    const result = await testFn()
    const duration = Date.now() - start
    return {
      name,
      passed: true,
      duration,
      details: result,
    }
  } catch (error) {
    const duration = Date.now() - start
    return {
      name,
      passed: false,
      error: error instanceof Error ? error.message : String(error),
      duration,
    }
  }
}

async function testBasicOperations() {
  console.log('\n📦 Testing Basic Operations...')
  const kv = getKVClient()
  const testKey = 'test:basic:connection'
  const testValue = { message: 'Hello KV!', timestamp: Date.now() }

  // Test SET
  const setTest = await runTest('SET operation', async () => {
    await kv.set(testKey, testValue, 60)
    return { key: testKey, value: testValue }
  })
  results.push(setTest)
  if (setTest.passed) {
    logSuccess(`SET: Stored value in ${setTest.duration}ms`)
  } else {
    logError(`SET: ${setTest.error}`)
  }

  // Test GET
  const getTest = await runTest('GET operation', async () => {
    const retrieved = await kv.get<typeof testValue>(testKey)
    if (!retrieved || retrieved.message !== testValue.message) {
      throw new Error('Retrieved value does not match')
    }
    return retrieved
  })
  results.push(getTest)
  if (getTest.passed) {
    logSuccess(`GET: Retrieved value in ${getTest.duration}ms`)
  } else {
    logError(`GET: ${getTest.error}`)
  }

  // Test EXISTS
  const existsTest = await runTest('EXISTS operation', async () => {
    const exists = await kv.exists(testKey)
    if (!exists) {
      throw new Error('Key should exist')
    }
    return exists
  })
  results.push(existsTest)
  if (existsTest.passed) {
    logSuccess(`EXISTS: Key exists in ${existsTest.duration}ms`)
  } else {
    logError(`EXISTS: ${existsTest.error}`)
  }

  // Test TTL
  const ttlTest = await runTest('TTL operation', async () => {
    const ttl = await kv.ttl(testKey)
    if (ttl < 0) {
      throw new Error(`Invalid TTL: ${ttl}`)
    }
    return ttl
  })
  results.push(ttlTest)
  if (ttlTest.passed) {
    logSuccess(`TTL: ${ttlTest.details} seconds remaining`)
  } else {
    logError(`TTL: ${ttlTest.error}`)
  }

  // Test DELETE
  const delTest = await runTest('DELETE operation', async () => {
    const deleted = await kv.del(testKey)
    if (deleted !== 1) {
      throw new Error(`Expected 1 key deleted, got ${deleted}`)
    }
    return deleted
  })
  results.push(delTest)
  if (delTest.passed) {
    logSuccess(`DELETE: Removed key in ${delTest.duration}ms`)
  } else {
    logError(`DELETE: ${delTest.error}`)
  }

  // Verify deletion
  const verifyDelTest = await runTest('Verify deletion', async () => {
    const exists = await kv.exists(testKey)
    if (exists) {
      throw new Error('Key should not exist after deletion')
    }
    return !exists
  })
  results.push(verifyDelTest)
  if (verifyDelTest.passed) {
    logSuccess('Verification: Key successfully deleted')
  } else {
    logError(`Verification: ${verifyDelTest.error}`)
  }
}

async function testSortedSetOperations() {
  console.log('\n📊 Testing Sorted Set Operations (Rate Limiting)...')
  const kv = getKVClient()
  const testKey = 'test:sorted:set'

  // Clean up any existing test data
  await kv.del(testKey)

  // Test ZADD
  const zaddTest = await runTest('ZADD operation', async () => {
    const now = Date.now()
    const added = await kv.zadd(testKey, now, `${now}-test1`)
    if (added !== 1) {
      throw new Error(`Expected 1 member added, got ${added}`)
    }
    return added
  })
  results.push(zaddTest)
  if (zaddTest.passed) {
    logSuccess(`ZADD: Added member in ${zaddTest.duration}ms`)
  } else {
    logError(`ZADD: ${zaddTest.error}`)
  }

  // Test ZCARD
  const zcardTest = await runTest('ZCARD operation', async () => {
    const count = await kv.zcard(testKey)
    if (count !== 1) {
      throw new Error(`Expected 1 member, got ${count}`)
    }
    return count
  })
  results.push(zcardTest)
  if (zcardTest.passed) {
    logSuccess(`ZCARD: Count is ${zcardTest.details}`)
  } else {
    logError(`ZCARD: ${zcardTest.error}`)
  }

  // Test ZRANGE
  const zrangeTest = await runTest('ZRANGE operation', async () => {
    const members = await kv.zrange(testKey, 0, -1)
    if (members.length !== 1) {
      throw new Error(`Expected 1 member, got ${members.length}`)
    }
    return members
  })
  results.push(zrangeTest)
  if (zrangeTest.passed) {
    const members = zrangeTest.details as string[] | undefined
    logSuccess(`ZRANGE: Retrieved ${members?.length || 0} members`)
  } else {
    logError(`ZRANGE: ${zrangeTest.error}`)
  }

  // Test ZREMRANGEBYSCORE
  const zremrangeTest = await runTest('ZREMRANGEBYSCORE operation', async () => {
    const removed = await kv.zremrangebyscore(testKey, 0, Date.now() - 1000)
    return removed
  })
  results.push(zremrangeTest)
  if (zremrangeTest.passed) {
    logSuccess(`ZREMRANGEBYSCORE: Removed ${zremrangeTest.details} members`)
  } else {
    logError(`ZREMRANGEBYSCORE: ${zremrangeTest.error}`)
  }

  // Clean up
  await kv.del(testKey)
}

async function testHashOperations() {
  console.log('\n🗂️  Testing Hash Operations...')
  const kv = getKVClient()
  const testKey = 'test:hash:operations'

  // Clean up
  await kv.del(testKey)

  // Test HSET
  const hsetTest = await runTest('HSET operation', async () => {
    const result = await kv.hset(testKey, 'field1', 'value1')
    if (result !== 1) {
      throw new Error(`Expected 1 field set, got ${result}`)
    }
    return result
  })
  results.push(hsetTest)
  if (hsetTest.passed) {
    logSuccess(`HSET: Set field in ${hsetTest.duration}ms`)
  } else {
    logError(`HSET: ${hsetTest.error}`)
  }

  // Test HGET
  const hgetTest = await runTest('HGET operation', async () => {
    const value = await kv.hget<string>(testKey, 'field1')
    if (value !== 'value1') {
      throw new Error(`Expected 'value1', got '${value}'`)
    }
    return value
  })
  results.push(hgetTest)
  if (hgetTest.passed) {
    logSuccess(`HGET: Retrieved value: ${hgetTest.details}`)
  } else {
    logError(`HGET: ${hgetTest.error}`)
  }

  // Test HGETALL
  const hgetallTest = await runTest('HGETALL operation', async () => {
    const hash = await kv.hgetall<{ field1: string }>(testKey)
    if (!hash || hash.field1 !== 'value1') {
      throw new Error('Hash data does not match')
    }
    return hash
  })
  results.push(hgetallTest)
  if (hgetallTest.passed) {
    const hashDetails = hgetallTest.details as Record<string, unknown> | undefined
    logSuccess(`HGETALL: Retrieved hash with ${hashDetails ? Object.keys(hashDetails).length : 0} fields`)
  } else {
    logError(`HGETALL: ${hgetallTest.error}`)
  }

  // Clean up
  await kv.del(testKey)
}

async function testRateLimiting() {
  console.log('\n🚦 Testing Rate Limiting...')
  const rateLimiter = getRateLimiter()
  const testIdentifier = `test:${Date.now()}`

  // Test rate limit check
  const checkTest = await runTest('Rate limit check', async () => {
    const config = RATE_LIMITS.api
    const result = await rateLimiter.check(testIdentifier, config)
    if (!result.allowed) {
      throw new Error('First request should be allowed')
    }
    if (result.remaining < config.maxRequests - 1) {
      throw new Error(`Expected remaining >= ${config.maxRequests - 1}, got ${result.remaining}`)
    }
    return result
  })
  results.push(checkTest)
  if (checkTest.passed) {
    const details = checkTest.details as { allowed: boolean; remaining: number }
    logSuccess(`Rate limit check: Allowed=${details.allowed}, Remaining=${details.remaining}`)
  } else {
    logError(`Rate limit check: ${checkTest.error}`)
  }

  // Test rate limit status
  const statusTest = await runTest('Rate limit status', async () => {
    const config = RATE_LIMITS.api
    const result = await rateLimiter.getStatus(testIdentifier, config)
    return result
  })
  results.push(statusTest)
  if (statusTest.passed) {
    const details = statusTest.details as { allowed: boolean; remaining: number }
    logSuccess(`Rate limit status: Allowed=${details.allowed}, Remaining=${details.remaining}`)
  } else {
    logError(`Rate limit status: ${statusTest.error}`)
  }

  // Test reset
  const resetTest = await runTest('Rate limit reset', async () => {
    const config = RATE_LIMITS.api
    await rateLimiter.reset(testIdentifier, config)
    return true
  })
  results.push(resetTest)
  if (resetTest.passed) {
    logSuccess(`Rate limit reset: Completed in ${resetTest.duration}ms`)
  } else {
    logError(`Rate limit reset: ${resetTest.error}`)
  }
}

async function testCounterOperations() {
  console.log('\n🔢 Testing Counter Operations...')
  const kv = getKVClient()
  const testKey = 'test:counter'

  // Clean up
  await kv.del(testKey)

  // Test INCR
  const incrTest = await runTest('INCR operation', async () => {
    const value = await kv.incr(testKey)
    if (value !== 1) {
      throw new Error(`Expected 1, got ${value}`)
    }
    return value
  })
  results.push(incrTest)
  if (incrTest.passed) {
    logSuccess(`INCR: Value is ${incrTest.details}`)
  } else {
    logError(`INCR: ${incrTest.error}`)
  }

  // Test INCRBY
  const incrbyTest = await runTest('INCRBY operation', async () => {
    const value = await kv.incrby(testKey, 5)
    if (value !== 6) {
      throw new Error(`Expected 6, got ${value}`)
    }
    return value
  })
  results.push(incrbyTest)
  if (incrbyTest.passed) {
    logSuccess(`INCRBY: Value is ${incrbyTest.details}`)
  } else {
    logError(`INCRBY: ${incrbyTest.error}`)
  }

  // Test DECR
  const decrTest = await runTest('DECR operation', async () => {
    const value = await kv.decr(testKey)
    if (value !== 5) {
      throw new Error(`Expected 5, got ${value}`)
    }
    return value
  })
  results.push(decrTest)
  if (decrTest.passed) {
    logSuccess(`DECR: Value is ${decrTest.details}`)
  } else {
    logError(`DECR: ${decrTest.error}`)
  }

  // Clean up
  await kv.del(testKey)
}

async function checkEnvironmentVariables() {
  console.log('\n🔍 Checking Environment Variables...')
  
  const required = [
    'KV_REST_API_URL',
    'KV_REST_API_TOKEN',
  ]

  const optional = [
    'KV_REST_API_READ_ONLY_TOKEN',
    'KV_URL',
    'REDIS_URL',
  ]

  let allPresent = true

  for (const key of required) {
    const value = process.env[key]
    if (value) {
      logSuccess(`${key}: Set (${value.substring(0, 20)}...)`)
    } else {
      logError(`${key}: NOT SET`)
      allPresent = false
    }
  }

  for (const key of optional) {
    const value = process.env[key]
    if (value) {
      logSuccess(`${key}: Set`)
    } else {
      logWarning(`${key}: Not set (optional)`)
    }
  }

  return allPresent
}

async function main() {
  console.log('🧪 KV Connection Test')
  console.log('=' .repeat(50))

  // Check environment
  const envOk = await checkEnvironmentVariables()
  if (!envOk) {
    console.error('\n❌ Required environment variables are missing!')
    process.exit(1)
  }

  // Run tests
  await testBasicOperations()
  await testSortedSetOperations()
  await testHashOperations()
  await testCounterOperations()
  await testRateLimiting()

  // Summary
  console.log('\n' + '='.repeat(50))
  console.log('📊 Test Summary')
  console.log('='.repeat(50))

  const passed = results.filter((r) => r.passed).length
  const failed = results.filter((r) => !r.passed).length
  const total = results.length
  const avgDuration = results.reduce((sum, r) => sum + (r.duration || 0), 0) / total

  console.log(`\n✅ Passed: ${passed}/${total}`)
  if (failed > 0) {
    console.log(`❌ Failed: ${failed}/${total}`)
    console.log('\nFailed tests:')
    results
      .filter((r) => !r.passed)
      .forEach((r) => {
        console.log(`  - ${r.name}: ${r.error}`)
      })
  }
  console.log(`⏱️  Average duration: ${avgDuration.toFixed(2)}ms`)

  if (failed === 0) {
    console.log('\n🎉 All tests passed! KV connection is working correctly.')
    process.exit(0)
  } else {
    console.log('\n⚠️  Some tests failed. Please check the errors above.')
    process.exit(1)
  }
}

main().catch((error) => {
  console.error('Fatal error:', error)
  process.exit(1)
})

