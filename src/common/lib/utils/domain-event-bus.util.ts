import type {
  DomainEventMap,
  DomainEventName,
} from "@/common/lib/types/domain-events.types";

type EventHandler<K extends DomainEventName> = (
  payload: DomainEventMap[K]
) => void | Promise<void>;

type ListenerRegistry = {
  [K in DomainEventName]?: Set<EventHandler<K>>;
};

export interface DomainEventBus {
  subscribe<K extends DomainEventName>(
    eventName: K,
    handler: EventHandler<K>
  ): () => void;
  publish<K extends DomainEventName>(
    eventName: K,
    payload: DomainEventMap[K]
  ): Promise<void>;
  clearAll(): void;
}

function createDomainEventBus(): DomainEventBus {
  const listeners: ListenerRegistry = {};

  return {
    subscribe<K extends DomainEventName>(
      eventName: K,
      handler: EventHandler<K>
    ): () => void {
      let bucket = listeners[eventName] as Set<EventHandler<K>> | undefined;
      if (!bucket) {
        bucket = new Set<EventHandler<K>>();
        listeners[eventName] = bucket as ListenerRegistry[K];
      }
      bucket.add(handler);

      return () => {
        bucket.delete(handler);
      };
    },

    async publish<K extends DomainEventName>(
      eventName: K,
      payload: DomainEventMap[K]
    ): Promise<void> {
      const bucket = listeners[eventName] as Set<EventHandler<K>> | undefined;
      if (!bucket || bucket.size === 0) return;

      await Promise.all(
        Array.from(bucket).map((handler) => Promise.resolve(handler(payload)))
      );
    },

    clearAll(): void {
      for (const key of Object.keys(listeners) as DomainEventName[]) {
        delete listeners[key];
      }
    },
  };
}

const globalForBus = globalThis as typeof globalThis & {
  __pulseLedgerEventBus?: DomainEventBus;
};

export const domainEventBus: DomainEventBus =
  globalForBus.__pulseLedgerEventBus ??
  (globalForBus.__pulseLedgerEventBus = createDomainEventBus());
