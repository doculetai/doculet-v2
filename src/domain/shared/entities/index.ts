/**
 * Shared Entities
 *
 * Base classes for entities and aggregate roots.
 */

// #region agent log
console.debug('[DEBUG] entities/index.ts:1 - Module loading started');
if (typeof globalThis !== 'undefined') {
  const logData = {
    location: 'entities/index.ts:1',
    message: 'Module loading started',
    data: { timestamp: Date.now() },
    timestamp: Date.now(),
    sessionId: 'debug-session',
    runId: 'build-investigation-2',
    hypothesisId: 'D',
  };
  try {
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logData),
    }).catch(() => {});
  } catch (_e) {}
}
// #endregion

export { Entity, EntityId, type UniqueId } from './entity'

// #region agent log
console.debug('[DEBUG] entities/index.ts:8 - About to export BaseDomainEvent');
if (typeof globalThis !== 'undefined') {
  const logData = {
    location: 'entities/index.ts:8',
    message: 'About to export BaseDomainEvent',
    data: { timestamp: Date.now() },
    timestamp: Date.now(),
    sessionId: 'debug-session',
    runId: 'build-investigation-2',
    hypothesisId: 'D',
  };
  try {
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logData),
    }).catch(() => {});
  } catch (_e) {}
}
// #endregion

export {
  AggregateRoot,
  BaseDomainEvent,
  type DomainEvent,
  type AuditInfo,
  createAuditInfo,
  updateAuditInfo,
} from './aggregate-root'

// #region agent log
console.debug('[DEBUG] entities/index.ts:18 - Exported BaseDomainEvent');
if (typeof globalThis !== 'undefined') {
  const logData = {
    location: 'entities/index.ts:18',
    message: 'Exported BaseDomainEvent',
    data: { timestamp: Date.now() },
    timestamp: Date.now(),
    sessionId: 'debug-session',
    runId: 'build-investigation-2',
    hypothesisId: 'D',
  };
  try {
    fetch('http://127.0.0.1:7245/ingest/74542ca4-c8b1-45f7-8638-1a22eab72e1d', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logData),
    }).catch(() => {});
  } catch (_e) {}
}
// #endregion
