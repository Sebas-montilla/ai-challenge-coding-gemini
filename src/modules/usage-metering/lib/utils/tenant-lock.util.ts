import type { TenantId } from "@/common/lib/types/shared.types";

const globalForLocks = globalThis as typeof globalThis & {
  __pulseLedgerTenantLocks?: Map<TenantId, Promise<void>>;
};

function getLockMap(): Map<TenantId, Promise<void>> {
  if (!globalForLocks.__pulseLedgerTenantLocks) {
    globalForLocks.__pulseLedgerTenantLocks = new Map<TenantId, Promise<void>>();
  }
  return globalForLocks.__pulseLedgerTenantLocks;
}

/**
 * Serializes critical usage ingestion & quota evaluation operations per tenant
 * so concurrent requests cannot race past the 5-minute idempotency check.
 */
export async function withTenantLock<T>(
  tenantId: TenantId,
  task: () => Promise<T>
): Promise<T> {
  const locks = getLockMap();
  const previous = locks.get(tenantId) ?? Promise.resolve();

  let releaseCurrent: () => void = () => {};
  const current = new Promise<void>((resolve) => {
    releaseCurrent = resolve;
  });

  const queuedTail = previous.then(() => current);
  locks.set(tenantId, queuedTail);

  await previous;
  try {
    return await task();
  } finally {
    releaseCurrent();
    if (locks.get(tenantId) === queuedTail) {
      locks.delete(tenantId);
    }
  }
}
