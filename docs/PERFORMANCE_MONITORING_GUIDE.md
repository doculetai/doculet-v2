# Performance Monitoring Guide

**Date**: January 2026  
**Status**: ✅ **IMPLEMENTED** - Query performance monitoring system active

---

## Overview

The performance monitoring system tracks database query performance, detects N+1 patterns, and identifies optimization opportunities throughout the application.

---

## Components

### 1. Query Performance Monitor

**Location**: `src/infrastructure/monitoring/query-performance-monitor.ts`

**Features**:
- Tracks query timing and counts
- Detects N+1 query patterns
- Identifies slow queries (>1 second)
- Logs operation summaries
- Sends metrics to debug log endpoint

**Usage**:
```typescript
import { queryPerformanceMonitor, trackQuery } from '@/infrastructure/monitoring/query-performance-monitor'

// Start tracking an operation
const operationId = `operation-${Date.now()}`
queryPerformanceMonitor.startOperation(
  operationId,
  'operationName',
  'file.ts:line',
  { metadata: 'value' }
)

// Track individual queries (automatically done in base repository)
const result = await trackQuery(
  'findByUserId',
  'documents',
  'select',
  'document-repository.ts:125',
  async () => {
    return await this.client.from('documents').select('*')
  }
)

// End operation
queryPerformanceMonitor.endOperation(operationId)
```

---

## Automatic Instrumentation

### Base Repository

All repositories extending `BaseSupabaseRepository` automatically track:
- Query execution time
- Query type (select, insert, update, delete)
- Table name
- Row counts
- Errors

**Example**:
```typescript
// Automatically tracked
const data = await this.executeQuery(
  'findById',
  this.client.from('documents').select('*').eq('id', id),
  'documents' // table name
)
```

---

## Manual Instrumentation

### Combined Verification Service

The `aggregateAndUpdate()` method is instrumented to track:
- Total operation duration
- Query count per sponsor
- Sequential vs parallel query patterns
- N+1 pattern detection

**What's Tracked**:
- Sponsor data fetching (documents + Mono balances)
- Query timing per sponsor
- Total operation time
- Query patterns (N+1 detection)

---

## Metrics Collected

### Query Metrics
- `operation`: Operation name
- `table`: Database table
- `queryType`: select, insert, update, delete, rpc
- `duration`: Execution time in milliseconds
- `rowCount`: Number of rows returned
- `error`: Error message if failed

### Operation Metrics
- `operationName`: Name of the operation
- `duration`: Total operation time
- `queryCount`: Total number of queries
- `queries`: Array of all queries executed
- `metadata`: Additional context

---

## N+1 Pattern Detection

The monitor automatically detects N+1 patterns when:
- Same table is queried 5+ times in a single operation
- Queries are executed sequentially in loops

**Example Detection**:
```
[Performance] N+1 query pattern detected: {
  operation: 'aggregateAndUpdate',
  patterns: ['documents: 10 queries', 'bank_accounts: 5 queries'],
  totalQueries: 15,
  duration: '2500ms'
}
```

---

## Slow Query Detection

Queries taking longer than 1 second are automatically logged:

```
[Performance] Slow query detected: {
  operation: 'findByUserId',
  table: 'documents',
  duration: '1500ms',
  location: 'document-repository.ts:125'
}
```

---

## Debug Log Integration

All performance metrics are sent to the debug log endpoint:
- Endpoint: `http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d`
- Format: NDJSON
- Session ID: `debug-session`
- Run ID: `perf-monitoring`
- Hypothesis ID: `PERF`

---

## Analyzing Performance Data

### 1. Query Timing Analysis

Look for:
- Queries taking >500ms (investigate)
- Queries taking >1000ms (optimize immediately)
- Patterns of slow queries on same table

### 2. N+1 Pattern Analysis

Look for:
- Same table queried multiple times in loops
- Sequential queries that could be parallelized
- Opportunities for batch fetching

### 3. Query Count Analysis

Look for:
- Operations with high query counts (>10)
- Operations that could be optimized with joins
- Opportunities for caching

---

## Optimization Opportunities

### Common Patterns to Optimize

1. **N+1 Queries in Loops**:
   ```typescript
   // ❌ Bad: N+1 pattern
   for (const sponsor of sponsors) {
     const docs = await documentRepo.findByUserId(sponsor.id)
   }
   
   // ✅ Good: Batch fetch
   const allDocs = await documentRepo.findByUserIds(sponsorIds)
   ```

2. **Sequential Queries**:
   ```typescript
   // ❌ Bad: Sequential
   const docs = await repo.findDocuments()
   const mono = await repo.findMono()
   
   // ✅ Good: Parallel
   const [docs, mono] = await Promise.all([
     repo.findDocuments(),
     repo.findMono()
   ])
   ```

3. **Missing Indexes**:
   - Check slow queries for missing indexes
   - Review query plans
   - Add composite indexes for common filters

---

## Example Analysis

### Combined Verification Service

**Current Pattern**:
- Fetches sponsorships (1 query)
- For each sponsor: fetches documents (N queries)
- For each sponsor: fetches Mono balances (N queries)
- **Total**: 1 + 2N queries

**Optimization Opportunity**:
- Batch fetch all sponsor documents in one query
- Batch fetch all Mono balances in one query
- **Optimized**: 3 queries total

---

## Monitoring in Production

### Recommended Setup

1. **Enable Performance Monitoring**:
   - Set `NODE_ENV=production`
   - Configure log aggregation (e.g., DataDog, New Relic)
   - Set up alerts for slow queries

2. **Metrics to Track**:
   - Average query duration
   - P95/P99 query duration
   - Query count per operation
   - N+1 pattern frequency
   - Slow query frequency

3. **Alerts**:
   - Alert on queries >2 seconds
   - Alert on N+1 patterns detected
   - Alert on query count >20 per operation

---

## Performance Monitoring API

### Get Statistics

```typescript
import { queryPerformanceMonitor } from '@/infrastructure/monitoring/query-performance-monitor'

const stats = queryPerformanceMonitor.getStats()
// {
//   activeOperations: 2,
//   totalQueries: 150,
//   slowQueries: 5,
//   averageQueryDuration: 45
// }
```

### Clear Logs

```typescript
queryPerformanceMonitor.clearLogs()
```

---

## Next Steps

1. **Add More Instrumentation**:
   - Instrument other high-traffic operations
   - Add instrumentation to API routes
   - Track external API calls

2. **Create Dashboard**:
   - Build performance dashboard
   - Visualize query patterns
   - Track trends over time

3. **Automated Optimization**:
   - Create alerts for N+1 patterns
   - Generate optimization suggestions
   - Track optimization impact

---

## Related Documentation

- `DDD_CA_RUNTIME_ISSUES_ANALYSIS.md` - Original performance concerns
- `OPTIMISTIC_LOCKING_IMPLEMENTATION.md` - Concurrency improvements
- `docs/UOW_REFACTORING_PLAN.md` - Transactional improvements

---

**Status**: ✅ Active - Performance monitoring is now tracking all database queries and operations.

