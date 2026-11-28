import type { CalendarEventItem } from '@sinapse/shared';

export interface ExternalCalendarSyncDelta {
  provider: 'GOOGLE_CALENDAR';
  externalEventId: string;
  externalEtag: string;
  syncedAtIso: string;
}

/**
 * Porta de integração futura com Google Calendar / provedores externos.
 * Os campos externalProvider, externalEventId e externalEtag já existem no schema Prisma.
 */
export interface GoogleCalendarSyncPort {
  isConnected(userId: string): Promise<boolean>;
  pushEvent(userId: string, event: CalendarEventItem): Promise<ExternalCalendarSyncDelta | null>;
  pullDelta(
    userId: string,
    sinceIso?: string,
  ): Promise<{ events: CalendarEventItem[]; nextSyncToken: string | null }>;
}
