import { create } from 'zustand'
import type { MeetupGroup, MeetupEvent, Contact, EventAttendance, ContactGroupMembership, EncounterNote, AppSettings } from '../db/types'
import * as db from '../db/database'

interface AppState {
  // Data
  groups: MeetupGroup[]
  events: MeetupEvent[]
  contacts: Contact[]
  attendances: EventAttendance[]
  memberships: ContactGroupMembership[]
  encounters: EncounterNote[]
  settings: AppSettings

  // UI state
  activeGroupFilter: string | null   // null = all groups
  searchQuery: string
  isLoading: boolean
  initialized: boolean
  toast: { message: string; type: 'success' | 'error' } | null

  // Init
  initialize: () => Promise<void>

  // Toast
  showToast: (message: string, type?: 'success' | 'error') => void
  clearToast: () => void

  // Groups
  setActiveGroupFilter: (id: string | null) => void
  refreshGroups: () => Promise<void>
  saveGroup: (data: Omit<MeetupGroup, 'id' | 'createdAt'> & { id?: string }) => Promise<void>
  deleteGroup: (id: string) => Promise<void>

  // Events
  refreshEvents: () => Promise<void>
  saveEvent: (data: Omit<MeetupEvent, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>
  deleteEvent: (id: string) => Promise<void>

  // Contacts
  setSearchQuery: (q: string) => void
  refreshContacts: () => Promise<void>
  saveContact: (data: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>
  deleteContact: (id: string) => Promise<void>

  // Attendances
  refreshAttendances: () => Promise<void>
  addAttendance: (eventId: string, contactId: string) => Promise<void>
  removeAttendance: (attendanceId: string) => Promise<void>

  // Memberships
  refreshMemberships: () => Promise<void>
  addMembership: (contactId: string, groupId: string) => Promise<void>
  removeMembership: (membershipId: string) => Promise<void>

  // Encounters
  refreshEncounters: () => Promise<void>
  saveEncounter: (data: Omit<EncounterNote, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>
  deleteEncounter: (id: string) => Promise<void>

  // Settings
  updateSetting: (key: keyof AppSettings, value: unknown) => Promise<void>

  // Derived helpers
  getFilteredContacts: () => Contact[]
  getNextEvent: () => MeetupEvent | undefined
  getContactsForEvent: (eventId: string) => Contact[]
  getEventsForContact: (contactId: string) => MeetupEvent[]
  getGroupsForContact: (contactId: string) => MeetupGroup[]
  getEncountersForContact: (contactId: string) => EncounterNote[]
}

export const useAppStore = create<AppState>((set, get) => ({
  groups: [],
  events: [],
  contacts: [],
  attendances: [],
  memberships: [],
  encounters: [],
  settings: { darkMode: false, language: 'en', onboardingDone: false },
  activeGroupFilter: null,
  searchQuery: '',
  isLoading: false,
  initialized: false,
  toast: null,

  initialize: async () => {
    set({ isLoading: true })
    try {
      await db.getDB() // ensure DB is ready
      const [groups, events, contacts, attendances, memberships, encounters, settings] = await Promise.all([
        db.getGroups(),
        db.getEvents(),
        db.getContacts(),
        db.getAttendancesByEvent('__all__').catch(() => [] as EventAttendance[]),
        db.getMembershipsByGroup('__all__').catch(() => [] as ContactGroupMembership[]),
        db.getEncountersByContact('__all__').catch(() => [] as EncounterNote[]),
        db.getSettings(),
      ])

      // Load all attendances, memberships, encounters individually
      const allAttendances: EventAttendance[] = []
      for (const e of events) {
        const a = await db.getAttendancesByEvent(e.id)
        allAttendances.push(...a)
      }

      const allMemberships: ContactGroupMembership[] = []
      for (const g of groups) {
        const m = await db.getMembershipsByGroup(g.id)
        allMemberships.push(...m)
      }

      const allEncounters: EncounterNote[] = []
      for (const c of contacts) {
        const enc = await db.getEncountersByContact(c.id)
        allEncounters.push(...enc)
      }

      set({
        groups, events, contacts,
        attendances: allAttendances,
        memberships: allMemberships,
        encounters: allEncounters,
        settings,
        isLoading: false,
        initialized: true
      })
    } catch (err) {
      console.error('Failed to initialize DB', err)
      set({ isLoading: false, initialized: true })
    }
  },

  showToast: (message, type = 'success') => {
    set({ toast: { message, type } })
    setTimeout(() => set({ toast: null }), 3000)
  },
  clearToast: () => set({ toast: null }),

  setActiveGroupFilter: (id) => set({ activeGroupFilter: id }),
  setSearchQuery: (q) => set({ searchQuery: q }),

  refreshGroups: async () => {
    const groups = await db.getGroups()
    set({ groups })
  },
  saveGroup: async (data) => {
    await db.saveGroup(data)
    await get().refreshGroups()
    get().showToast('Group saved')
  },
  deleteGroup: async (id) => {
    await db.deleteGroup(id)
    await get().refreshGroups()
    get().showToast('Group deleted')
  },

  refreshEvents: async () => {
    const events = await db.getEvents()
    set({ events })
  },
  saveEvent: async (data) => {
    await db.saveEvent(data)
    await get().refreshEvents()
    get().showToast('Event saved')
  },
  deleteEvent: async (id) => {
    await db.deleteEvent(id)
    await get().refreshEvents()
    get().showToast('Event deleted')
  },

  refreshContacts: async () => {
    const contacts = await db.getContacts()
    set({ contacts })
  },
  saveContact: async (data) => {
    await db.saveContact(data)
    await get().refreshContacts()
    get().showToast('Contact saved')
  },
  deleteContact: async (id) => {
    await db.deleteContact(id)
    await get().refreshContacts()
    get().showToast('Contact deleted')
  },

  refreshAttendances: async () => {
    const { events } = get()
    const all: EventAttendance[] = []
    for (const e of events) all.push(...await db.getAttendancesByEvent(e.id))
    set({ attendances: all })
  },
  addAttendance: async (eventId, contactId) => {
    const existing = get().attendances.find(a => a.eventId === eventId && a.contactId === contactId)
    if (existing) return
    const att = await db.saveAttendance({ eventId, contactId, confirmed: 'confirmed' })

    // Auto-set firstMet on contact
    const contact = get().contacts.find(c => c.id === contactId)
    const event = get().events.find(e => e.id === eventId)
    if (contact && event && !contact.firstMetEventId) {
      await db.saveContact({
        ...contact,
        firstMetEventId: eventId,
        firstMetGroupId: event.groupId,
        firstMetDate: event.eventDate
      })
      await get().refreshContacts()
    }

    // Ensure group membership
    if (event) await get().addMembership(contactId, event.groupId)

    set(s => ({ attendances: [...s.attendances, att] }))

    // Update encounter count on contact
    const encCount = get().encounters.filter(e => e.contactId === contactId).length + 1
    if (contact) {
      const score = db.computeRelationshipScore({ ...contact, totalEncounters: encCount }, encCount)
      await db.saveContact({ ...contact, totalEncounters: encCount, relationshipScore: score })
      await get().refreshContacts()
    }
  },
  removeAttendance: async (id) => {
    await db.deleteAttendance(id)
    set(s => ({ attendances: s.attendances.filter(a => a.id !== id) }))
  },

  refreshMemberships: async () => {
    const { groups } = get()
    const all: ContactGroupMembership[] = []
    for (const g of groups) all.push(...await db.getMembershipsByGroup(g.id))
    set({ memberships: all })
  },
  addMembership: async (contactId, groupId) => {
    const existing = get().memberships.find(m => m.contactId === contactId && m.groupId === groupId)
    if (existing) return
    const m = await db.saveMembership({ contactId, groupId, joinedAt: new Date().toISOString() })
    set(s => ({ memberships: [...s.memberships, m] }))
  },
  removeMembership: async (id) => {
    await db.deleteMembership(id)
    set(s => ({ memberships: s.memberships.filter(m => m.id !== id) }))
  },

  refreshEncounters: async () => {
    const { contacts } = get()
    const all: EncounterNote[] = []
    for (const c of contacts) all.push(...await db.getEncountersByContact(c.id))
    set({ encounters: all })
  },
  saveEncounter: async (data) => {
    const note = await db.saveEncounter(data)
    set(s => {
      const filtered = s.encounters.filter(e => e.id !== note.id)
      return { encounters: [...filtered, note] }
    })
    // Update contact relationship score
    const contact = get().contacts.find(c => c.id === data.contactId)
    if (contact) {
      const encCount = get().encounters.filter(e => e.contactId === data.contactId).length
      const score = db.computeRelationshipScore(contact, encCount)
      await db.saveContact({ ...contact, totalEncounters: encCount, relationshipScore: score })
      await get().refreshContacts()
    }
    get().showToast('Note saved')
  },
  deleteEncounter: async (id) => {
    await db.deleteEncounter(id)
    set(s => ({ encounters: s.encounters.filter(e => e.id !== id) }))
    get().showToast('Note deleted')
  },

  updateSetting: async (key, value) => {
    await db.saveSetting(key, value)
    set(s => ({ settings: { ...s.settings, [key]: value } }))
  },

  // Derived
  getFilteredContacts: () => {
    const { contacts, attendances, memberships, activeGroupFilter, searchQuery } = get()
    let list = contacts
    if (activeGroupFilter) {
      const contactIds = new Set(memberships.filter(m => m.groupId === activeGroupFilter).map(m => m.contactId))
      list = list.filter(c => contactIds.has(c.id))
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      list = list.filter(c =>
        c.nickname.toLowerCase().includes(q) ||
        (c.displayName?.toLowerCase().includes(q)) ||
        (c.mbti?.toLowerCase().includes(q)) ||
        (c.occupation?.toLowerCase().includes(q)) ||
        (c.location?.toLowerCase().includes(q)) ||
        (c.tags.some(t => t.toLowerCase().includes(q)))
      )
    }
    return list.sort((a, b) => b.relationshipScore - a.relationshipScore)
  },

  getNextEvent: () => {
    const { events, activeGroupFilter } = get()
    const now = new Date().toISOString()
    let upcoming = events.filter(e => e.eventDate >= now)
    if (activeGroupFilter) upcoming = upcoming.filter(e => e.groupId === activeGroupFilter)
    return upcoming.sort((a, b) => a.eventDate.localeCompare(b.eventDate))[0]
  },

  getContactsForEvent: (eventId) => {
    const { attendances, contacts } = get()
    const ids = new Set(attendances.filter(a => a.eventId === eventId).map(a => a.contactId))
    return contacts.filter(c => ids.has(c.id))
  },

  getEventsForContact: (contactId) => {
    const { attendances, events } = get()
    const eventIds = new Set(attendances.filter(a => a.contactId === contactId).map(a => a.eventId))
    return events.filter(e => eventIds.has(e.id)).sort((a, b) => b.eventDate.localeCompare(a.eventDate))
  },

  getGroupsForContact: (contactId) => {
    const { memberships, groups } = get()
    const groupIds = new Set(memberships.filter(m => m.contactId === contactId).map(m => m.groupId))
    return groups.filter(g => groupIds.has(g.id))
  },

  getEncountersForContact: (contactId) => {
    return get().encounters.filter(e => e.contactId === contactId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },
}))
