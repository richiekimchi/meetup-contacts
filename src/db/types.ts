export interface MeetupGroup {
  id: string
  name: string
  description?: string
  colorTag: string  // hex color
  bandId?: string   // NAVER BAND group ID
  memberCount?: number
  createdAt: string
  syncedAt?: string
}

export interface MeetupEvent {
  id: string
  groupId: string
  title: string
  eventDate: string        // ISO8601
  locationName?: string
  locationAddress?: string
  notes?: string
  attendanceCount?: number
  reminderSet: boolean
  reminderAt?: string      // ISO8601
  bandPostKey?: string
  createdAt: string
  updatedAt: string
}

export type InterestLevel = 0 | 1 | 2 | 3 | 4 | 5
export type ConfirmationStatus = 'confirmed' | 'no-show' | 'pending'
export type MoodTag = 'great' | 'warm' | 'neutral' | 'awkward' | 'deep-talk' | 'funny'

export interface Contact {
  id: string
  // BAND-sourced
  nickname: string
  bandUserKey?: string
  birthYear?: number
  ageDisplay?: string      // "40대" or "1975년생"
  location?: string        // city/district
  avatarUrl?: string       // external URL
  avatarData?: string      // base64 cached locally

  // Personal observation fields
  displayName?: string     // user's own label
  personality?: string
  mbti?: string
  occupation?: string
  appearanceNotes?: string
  notableQuotes?: string
  tags: string[]           // ["funny","bookworm","hiker"]
  interestLevel: InterestLevel
  followUpNote?: string
  followUpDone: boolean

  // Social handles
  kakaoId?: string
  lineId?: string
  instagramHandle?: string

  // Auto-populated
  firstMetGroupId?: string
  firstMetEventId?: string
  firstMetDate?: string

  // Cached metrics
  relationshipScore: number
  totalEncounters: number

  createdAt: string
  updatedAt: string
}

export interface EventAttendance {
  id: string
  eventId: string
  contactId: string
  confirmed: ConfirmationStatus
}

export interface ContactGroupMembership {
  id: string
  contactId: string
  groupId: string
  joinedAt: string
}

export interface EncounterNote {
  id: string
  contactId: string
  eventId?: string
  noteText: string
  mood?: MoodTag
  topicsDiscussed: string[]
  createdAt: string
  updatedAt: string
}

export interface IcebreakerTemplate {
  id: string
  triggerTag?: string
  text: string
  isBuiltIn: boolean
  createdAt: string
}

export interface AppSettings {
  darkMode: boolean
  language: 'en' | 'ko'
  bandAccessToken?: string
  onboardingDone: boolean
}
