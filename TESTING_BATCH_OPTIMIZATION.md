# Testing Batch Fetch Optimization

**Date**: January 2026  
**Status**: 📋 **READY FOR TESTING**

---

## Overview

This guide helps you test the batch fetch optimization for Combined Verification to verify:
1. Query reduction (N+1 pattern eliminated)
2. Performance improvement
3. Correct functionality

---

## Prerequisites

1. ✅ Application running
2. ✅ Database accessible
3. ✅ Debug log endpoint active: `http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d`
4. ✅ Log file path: `/Users/goldmay/projects/doculet-v2/.cursor/debug.log`

---

## Test Scenarios

### Scenario 1: Student with Multiple Sponsors (Recommended)

**Setup**:
- Student with 5-10 accepted sponsorships
- Each sponsor should have verified documents
- Some sponsors should have Mono-linked bank accounts

**Expected Results**:
- Query count: **3 queries** (instead of 1 + 2N)
- For 10 sponsors: 21 queries → 3 queries (86% reduction)
- Performance logs showing batch operations

---

### Scenario 2: Student with No Sponsors

**Setup**:
- Student with no sponsorships

**Expected Results**:
- Query count: **2 queries** (student documents + student Mono)
- No batch operations (no sponsors to batch)
- Fast execution

---

### Scenario 3: Student with Many Sponsors (Stress Test)

**Setup**:
- Student with 20+ accepted sponsorships

**Expected Results**:
- Query count: **3 queries** (instead of 1 + 2N)
- For 20 sponsors: 41 queries → 3 queries (93% reduction)
- Significant performance improvement

---

## Testing Methods

### Method 1: API Endpoint (Recommended)

**Endpoint**: `GET /api/v2/verifications/combined`

**Request**:
```bash
curl -X GET "http://localhost:3000/api/v2/verifications/combined?includeMono=true" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Or via browser**:
```
http://localhost:3000/api/v2/verifications/combined?includeMono=true
```

---

### Method 2: Frontend Page

**URL**: `/student/verifications/combined`

**Steps**:
1. Navigate to the combined verification page
2. Click "Refresh" or load the page
3. Check network tab for API call
4. Review debug logs

---

### Method 3: Direct Service Call (For Development)

```typescript
import { getMediator } from '@/application/mediator-instance'
import { GetCombinedVerificationQuery } from '@/application/verification/queries/get-combined-verification'

const mediator = await getMediator()
const result = await mediator.query(
  new GetCombinedVerificationQuery(studentId, {
    includeMono: true,
  })
)
```

---

## What to Check in Logs

### 1. Batch Operation Logs

Look for these log entries in `/Users/goldmay/projects/doculet-v2/.cursor/debug.log`:

**Starting Batch Fetch**:
```json
{
  "message": "Starting sponsor data fetch (BATCH OPTIMIZED)",
  "data": {
    "sponsorCount": 10,
    "optimization": "batch-fetch"
  }
}
```

**Batch Documents Fetched**:
```json
{
  "message": "Batch sponsor documents fetched (OPTIMIZED)",
  "data": {
    "operation": "findByUserIds",
    "table": "documents",
    "duration": 45,
    "sponsorCount": 10,
    "queryCount": 1,
    "optimization": "batch-fetch"
  }
}
```

**Batch Mono Fetched**:
```json
{
  "message": "Batch Mono balances fetched (OPTIMIZED)",
  "data": {
    "operation": "getMonoBalancesBatch",
    "duration": 120,
    "sponsorCount": 10,
    "queryCount": 1,
    "optimization": "batch-fetch"
  }
}
```

**All Sponsors Processed**:
```json
{
  "message": "All sponsors processed (BATCH OPTIMIZED)",
  "data": {
    "sponsorCount": 10,
    "operation": "batch-fetch",
    "duration": 200,
    "queryCount": 2,
    "totalQueriesBefore": 21,
    "totalQueriesAfter": 3,
    "optimization": "86-97% reduction"
  }
}
```

---

### 2. Query Count Verification

**Key Metrics**:
- `totalQueriesBefore`: Should be `1 + 2 * sponsorCount`
- `totalQueriesAfter`: Should be `3` (or `2` if no Mono)
- `queryCount`: Should be `2` (documents + Mono) or `1` (documents only)

**Example for 10 sponsors**:
- Before: `1 + 2*10 = 21 queries`
- After: `3 queries`
- Reduction: `86%`

---

### 3. Performance Metrics

**Check Duration**:
- Batch document fetch: Should be < 100ms for typical cases
- Batch Mono fetch: Should be < 200ms for typical cases
- Total operation: Should be significantly faster than before

---

## Verification Checklist

- [ ] Logs show "BATCH OPTIMIZED" messages
- [ ] Query count matches expected reduction
- [ ] `findByUserIds` is called (not multiple `findByUserId`)
- [ ] `getMonoBalancesBatch` is called (not multiple `getMonoBalances`)
- [ ] Response data is correct (all sponsor data present)
- [ ] No errors in logs
- [ ] Performance improvement visible

---

## Troubleshooting

### No Batch Logs Appearing

**Possible Causes**:
1. No sponsors in the test data
2. Log endpoint not accessible
3. Code path not being hit

**Solutions**:
- Verify test data has sponsors
- Check log endpoint is running
- Add console.log to verify code execution

---

### Query Count Not Reduced

**Possible Causes**:
1. Batch methods not being called
2. Fallback to old code path
3. Error in batch implementation

**Solutions**:
- Check logs for batch operation messages
- Verify batch methods are implemented correctly
- Check for errors in logs

---

### Performance Not Improved

**Possible Causes**:
1. Small number of sponsors (optimization less noticeable)
2. Database performance issues
3. Network latency

**Solutions**:
- Test with more sponsors (10+)
- Check database query performance
- Compare before/after with same data

---

## Expected Log Sequence

For a student with 10 sponsors:

1. `Starting sponsor data fetch (BATCH OPTIMIZED)` - sponsorCount: 10
2. `Batch sponsor documents fetched (OPTIMIZED)` - queryCount: 1, duration: ~45ms
3. `Batch Mono balances fetched (OPTIMIZED)` - queryCount: 1, duration: ~120ms
4. `All sponsors processed (BATCH OPTIMIZED)` - totalQueriesBefore: 21, totalQueriesAfter: 3

---

## Success Criteria

✅ **Optimization Working If**:
- Query count reduced from 1+2N to 3
- Batch operation logs present
- Response data correct
- Performance improved

❌ **Needs Investigation If**:
- Query count not reduced
- No batch logs
- Errors in execution
- Data missing or incorrect

---

## Next Steps After Testing

1. **If Successful**:
   - Document performance improvements
   - Remove instrumentation (optional, after verification)
   - Deploy to production

2. **If Issues Found**:
   - Review logs for errors
   - Check batch method implementations
   - Verify data structure matches

---

**Status**: ✅ **READY** - All code implemented, ready for testing.

