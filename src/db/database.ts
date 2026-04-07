import { openDB, type IDBPDatabase } from 'idb'
import type {
  MeetupGroup, MeetupEvent, Contact, EventAttendance,
  ContactGroupMembership, EncounterNote, IcebreakerTemplate, AppSettings
} from './types'

const DB_NAME = 'meetup-contacts-db'
const DB_VERSION = 1

type DB = IDBPDatabase<{
  groups: { key: string; value: MeetupGroup; indexes: { 'by-name': string } }
  events: { key: string; value: MeetupEvent; indexes: { 'by-group': string; 'by-date': string } }
  contacts: { key: string; value: Contact; indexes: { 'by-nickname': string; 'by-interest': number } }
  attendances: { key: string; value: EventAttendance; indexes: { 'by-event': string; 'by-contact': string } }
  memberships: { key: string; value: ContactGroupMembership; indexes: { 'by-contact': string; 'by-group': string } }
  encounters: { key: string; value: EncounterNote; indexes: { 'by-contact': string; 'by-event': string } }
  icebreakers: { key: string; value: IcebreakerTemplate; indexes: { 'by-tag': string } }
  settings: { key: string; value: { key: string; value: unknown } }
}>

let dbPromise: Promise<DB> | null = null

export function getDB(): Promise<DB> {
  if (!dbPromise) dbPromise = _initDB()
  return dbPromise
}

async function _initDB(): Promise<DB> {
  const dbInstance = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Groups
      const groups = db.createObjectStore('groups', { keyPath: 'id' })
      groups.createIndex('by-name', 'name')

      // Events
      const events = db.createObjectStore('events', { keyPath: 'id' })
      events.createIndex('by-group', 'groupId')
      events.createIndex('by-date', 'eventDate')

      // Contacts
      const contacts = db.createObjectStore('contacts', { keyPath: 'id' })
      contacts.createIndex('by-nickname', 'nickname')
      contacts.createIndex('by-interest', 'interestLevel')

      // Event Attendances
      const attendances = db.createObjectStore('attendances', { keyPath: 'id' })
      attendances.createIndex('by-event', 'eventId')
      attendances.createIndex('by-contact', 'contactId')

      // Group Memberships
      const memberships = db.createObjectStore('memberships', { keyPath: 'id' })
      memberships.createIndex('by-contact', 'contactId')
      memberships.createIndex('by-group', 'groupId')

      // Encounter Notes
      const encounters = db.createObjectStore('encounters', { keyPath: 'id' })
      encounters.createIndex('by-contact', 'contactId')
      encounters.createIndex('by-event', 'eventId')

      // Icebreakers
      const icebreakers = db.createObjectStore('icebreakers', { keyPath: 'id' })
      icebreakers.createIndex('by-tag', 'triggerTag')

      // Settings (key/value)
      db.createObjectStore('settings', { keyPath: 'key' })
    }
  }) as unknown as DB

  await seedIcebreakers(dbInstance)
  return dbInstance
}

async function seedIcebreakers(db: DB) {
  const existing = await (db as IDBPDatabase).getAll('icebreakers')
  if (existing.length > 0) return

  const builtIns: IcebreakerTemplate[] = [
    { id: crypto.randomUUID(), triggerTag: 'hiking', text: '요즘 등산 가셨나요? 좋은 코스 있으면 알려주세요!', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), triggerTag: 'travel', text: '최근에 여행 다녀오셨어요? 어디가 제일 좋으셨어요?', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), triggerTag: 'food', text: '요즘 맛집 발견하신 곳 있으세요?', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), triggerTag: 'ENFP', text: '요즘 가장 설레는 일이 뭐예요?', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), triggerTag: 'INTJ', text: '요즘 어떤 프로젝트나 목표에 집중하고 계세요?', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), triggerTag: 'music', text: '요즘 어떤 음악 많이 들으세요?', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), triggerTag: 'books', text: '최근에 인상 깊게 읽은 책 있으세요?', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), triggerTag: 'fitness', text: '요즘 어떤 운동 하고 계세요?', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), text: '이 모임에는 어떻게 알고 오시게 됐어요?', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), text: '요즘 일상에서 제일 재미있는 게 뭐예요?', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), text: '다음 달엔 어떤 계획 있으세요?', isBuiltIn: true, createdAt: new Date().toISOString() },
    { id: crypto.randomUUID(), text: '이 도시에서 제일 좋아하는 장소가 있어요?', isBuiltIn: true, createdAt: new Date().toISOString() },
  ]
  for (const t of builtIns) {
    await (db as IDBPDatabase).put('icebreakers', t)
  }
}

// ── Generic helpers ──────────────────────────────────────────────────────────

function uid() { return crypto.randomUUID() }
function now() { return new Date().toISOString() }

// ── Groups ───────────────────────────────────────────────────────────────────

export async function getGroups(): Promise<MeetupGroup[]> {
  const db = await getDB()
  return (db as IDBPDatabase).getAll('groups')
}

export async function saveGroup(data: Omit<MeetupGroup, 'id' | 'createdAt'> & { id?: string }): Promise<MeetupGroup> {
  const db = await getDB()
  const group: MeetupGroup = {
    ...data,
    id: data.id ?? uid(),
    createdAt: data.id ? (((await (db as IDBPDatabase).get('groups', data.id)) as MeetupGroup)?.createdAt ?? now()) : now()
  }
  await (db as IDBPDatabase).put('groups', group)
  return group
}

export async function deleteGroup(id: string): Promise<void> {
  const db = await getDB()
  await (db as IDBPDatabase).delete('groups', id)
}

// ── Events ───────────────────────────────────────────────────────────────────

export async function getEvents(): Promise<MeetupEvent[]> {
  const db = await getDB()
  return (db as IDBPDatabase).getAll('events')
}

export async function getEventsByGroup(groupId: string): Promise<MeetupEvent[]> {
  const db = await getDB()
  return (db as IDBPDatabase).getAllFromIndex('events', 'by-group', groupId)
}

export async function saveEvent(data: Omit<MeetupEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<MeetupEvent> {
  const db = await getDB()
  const existing: MeetupEvent | undefined = data.id ? await (db as IDBPDatabase).get('events', data.id) : undefined
  const event: MeetupEvent = {
    ...data,
    id: data.id ?? uid(),
    createdAt: existing?.createdAt ?? now(),
    updatedAt: now()
  }
  await (db as IDBPDatabase).put('events', event)
  return event
}

export async function deleteEvent(id: string): Promise<void> {
  const db = await getDB()
  await (db as IDBPDatabase).delete('events', id)
}

// ── Contacts ─────────────────────────────────────────────────────────────────

export async function getContacts(): Promise<Contact[]> {
  const db = await getDB()
  return (db as IDBPDatabase).getAll('contacts')
}

export async function getContact(id: string): Promise<Contact | undefined> {
  const db = await getDB()
  return (db as IDBPDatabase).get('contacts', id)
}

export async function saveContact(data: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<Contact> {
  const db = await getDB()
  const existing: Contact | undefined = data.id ? await (db as IDBPDatabase).get('contacts', data.id) : undefined
  const contact: Contact = {
    ...data,
    id: data.id ?? uid(),
    createdAt: existing?.createdAt ?? now(),
    updatedAt: now()
  }
  await (db as IDBPDatabase).put('contacts', contact)
  return contact
}

export async function deleteContact(id: string): Promise<void> {
  const db = await getDB()
  await (db as IDBPDatabase).delete('contacts', id)
}

// ── Attendances ───────────────────────────────────────────────────────────────

export async function getAttendancesByEvent(eventId: string): Promise<EventAttendance[]> {
  const db = await getDB()
  return (db as IDBPDatabase).getAllFromIndex('attendances', 'by-event', eventId)
}

export async function getAttendancesByContact(contactId: string): Promise<EventAttendance[]> {
  const db = await getDB()
  return (db as IDBPDatabase).getAllFromIndex('attendances', 'by-contact', contactId)
}

export async function saveAttendance(data: Omit<EventAttendance, 'id'> & { id?: string }): Promise<EventAttendance> {
  const db = await getDB()
  const attendance: EventAttendance = { ...data, id: data.id ?? uid() }
  await (db as IDBPDatabase).put('attendances', attendance)
  return attendance
}

export async function deleteAttendance(id: string): Promise<void> {
  const db = await getDB()
  await (db as IDBPDatabase).delete('attendances', id)
}

// ── Memberships ───────────────────────────────────────────────────────────────

export async function getMembershipsByContact(contactId: string): Promise<ContactGroupMembership[]> {
  const db = await getDB()
  return (db as IDBPDatabase).getAllFromIndex('memberships', 'by-contact', contactId)
}

export async function getMembershipsByGroup(groupId: string): Promise<ContactGroupMembership[]> {
  const db = await getDB()
  return (db as IDBPDatabase).getAllFromIndex('memberships', 'by-group', groupId)
}

export async function saveMembership(data: Omit<ContactGroupMembership, 'id'> & { id?: string }): Promise<ContactGroupMembership> {
  const db = await getDB()
  const m: ContactGroupMembership = { ...data, id: data.id ?? uid() }
  await (db as IDBPDatabase).put('memberships', m)
  return m
}

export async function deleteMembership(id: string): Promise<void> {
  const db = await getDB()
  await (db as IDBPDatabase).delete('memberships', id)
}

// ── Encounter Notes ───────────────────────────────────────────────────────────

export async function getEncountersByContact(contactId: string): Promise<EncounterNote[]> {
  const db = await getDB()
  const notes: EncounterNote[] = await (db as IDBPDatabase).getAllFromIndex('encounters', 'by-contact', contactId)
  return notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function saveEncounter(data: Omit<EncounterNote, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<EncounterNote> {
  const db = await getDB()
  const existing: EncounterNote | undefined = data.id ? await (db as IDBPDatabase).get('encounters', data.id) : undefined
  const note: EncounterNote = {
    ...data,
    id: data.id ?? uid(),
    createdAt: existing?.createdAt ?? now(),
    updatedAt: now()
  }
  await (db as IDBPDatabase).put('encounters', note)
  return note
}

export async function deleteEncounter(id: string): Promise<void> {
  const db = await getDB()
  await (db as IDBPDatabase).delete('encounters', id)
}

// ── Icebreakers ───────────────────────────────────────────────────────────────

export async function getIcebreakers(): Promise<IcebreakerTemplate[]> {
  const db = await getDB()
  return (db as IDBPDatabase).getAll('icebreakers')
}

export async function saveIcebreaker(data: Omit<IcebreakerTemplate, 'id' | 'createdAt'> & { id?: string }): Promise<IcebreakerTemplate> {
  const db = await getDB()
  const t: IcebreakerTemplate = { ...data, id: data.id ?? uid(), createdAt: now() }
  await (db as IDBPDatabase).put('icebreakers', t)
  return t
}

export async function deleteIcebreaker(id: string): Promise<void> {
  const db = await getDB()
  await (db as IDBPDatabase).delete('icebreakers', id)
}

// ── Settings ──────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<AppSettings> {
  const db = await getDB()
  const raw = await (db as IDBPDatabase).getAll('settings')
  const map: Record<string, unknown> = {}
  for (const { key, value } of raw) map[key] = value
  return {
    darkMode: (map.darkMode as boolean) ?? false,
    language: (map.language as 'en' | 'ko') ?? 'en',
    bandAccessToken: map.bandAccessToken as string | undefined,
    onboardingDone: (map.onboardingDone as boolean) ?? false
  }
}

export async function saveSetting(key: keyof AppSettings, value: unknown): Promise<void> {
  const db = await getDB()
  await (db as IDBPDatabase).put('settings', { key, value })
}

// ── Relationship score ────────────────────────────────────────────────────────

export function computeRelationshipScore(contact: Contact, encounterCount: number): number {
  const base = encounterCount * 10
  const interest = contact.interestLevel * 5
  const score = Math.min(100, base + interest)
  return score
}

export function scoreLabel(score: number): string {
  if (score >= 71) return 'Close'
  if (score >= 41) return 'Familiar'
  if (score >= 21) return 'Acquaintance'
  return 'New'
}

// ── Full export / import ──────────────────────────────────────────────────────

export async function exportAllData(): Promise<string> {
  const db = await getDB()
  const data = {
    exportedAt: now(),
    version: 1,
    groups: await (db as IDBPDatabase).getAll('groups'),
    events: await (db as IDBPDatabase).getAll('events'),
    contacts: await (db as IDBPDatabase).getAll('contacts'),
    attendances: await (db as IDBPDatabase).getAll('attendances'),
    memberships: await (db as IDBPDatabase).getAll('memberships'),
    encounters: await (db as IDBPDatabase).getAll('encounters'),
    icebreakers: await (db as IDBPDatabase).getAll('icebreakers'),
  }
  return JSON.stringify(data, null, 2)
}

export async function importAllData(jsonStr: string): Promise<void> {
  const db = await getDB()
  const data = JSON.parse(jsonStr)
  const stores = ['groups', 'events', 'contacts', 'attendances', 'memberships', 'encounters', 'icebreakers'] as const
  for (const store of stores) {
    if (data[store]) {
      for (const item of data[store]) {
        await (db as IDBPDatabase).put(store, item)
      }
    }
  }
}
