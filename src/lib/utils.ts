import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, differenceInDays, parseISO } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function uid(): string {
  return crypto.randomUUID()
}

export function formatDate(iso: string): string {
  return format(parseISO(iso), 'MMM d, yyyy')
}

export function formatDateTime(iso: string): string {
  return format(parseISO(iso), 'MMM d, yyyy · h:mm a')
}

export function timeAgo(iso: string): string {
  return formatDistanceToNow(parseISO(iso), { addSuffix: true })
}

export function daysSince(iso: string): number {
  return differenceInDays(new Date(), parseISO(iso))
}

export function isFuture(iso: string): boolean {
  return parseISO(iso) > new Date()
}

export function isPast(iso: string): boolean {
  return parseISO(iso) < new Date()
}

export function daysUntil(iso: string): number {
  return differenceInDays(parseISO(iso), new Date())
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

export const GROUP_COLORS = [
  '#7c3aed', // violet
  '#2563eb', // blue
  '#059669', // emerald
  '#dc2626', // red
  '#d97706', // amber
  '#db2777', // pink
  '#0891b2', // cyan
  '#65a30d', // lime
]

export const MBTI_TYPES = [
  'INTJ','INTP','ENTJ','ENTP',
  'INFJ','INFP','ENFJ','ENFP',
  'ISTJ','ISFJ','ESTJ','ESFJ',
  'ISTP','ISFP','ESTP','ESFP'
]

export const MOOD_LABELS: Record<string, { label: string; emoji: string; color: string }> = {
  great:      { label: 'Great',      emoji: '🌟', color: 'text-yellow-400' },
  warm:       { label: 'Warm',       emoji: '☀️',  color: 'text-orange-400' },
  neutral:    { label: 'Neutral',    emoji: '😌',  color: 'text-gray-400' },
  awkward:    { label: 'Awkward',    emoji: '😅',  color: 'text-blue-400' },
  'deep-talk':{ label: 'Deep Talk',  emoji: '💬',  color: 'text-purple-400' },
  funny:      { label: 'Funny',      emoji: '😂',  color: 'text-green-400' },
}

export function scoreColor(score: number): string {
  if (score >= 71) return 'text-yellow-400'
  if (score >= 41) return 'text-green-400'
  if (score >= 21) return 'text-blue-400'
  return 'text-gray-400'
}

export function scoreBg(score: number): string {
  if (score >= 71) return 'bg-yellow-400'
  if (score >= 41) return 'bg-green-400'
  if (score >= 21) return 'bg-blue-400'
  return 'bg-gray-400'
}

export function scoreLabel(score: number): string {
  if (score >= 71) return 'Close'
  if (score >= 41) return 'Familiar'
  if (score >= 21) return 'Acquaintance'
  return 'New'
}
