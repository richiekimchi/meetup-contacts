import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft, Edit, Trash2, Star, MapPin, Briefcase, MessageCircle,
  Lightbulb, Clock, CheckSquare, Square, ExternalLink, Plus, X, CalendarDays
} from 'lucide-react'
import { useAppStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Dialog } from '@/components/ui/dialog'
import { formatDate, timeAgo, scoreLabel, scoreBg, MOOD_LABELS, cn } from '@/lib/utils'
import type { EncounterNote, MoodTag, IcebreakerTemplate } from '@/db/types'
import * as db from '@/db/database'

type Tab = 'profile' | 'timeline' | 'notes' | 'icebreakers'

export function ContactDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    contacts, groups, events, encounters,
    saveEncounter, deleteEncounter, deleteContact, saveContact,
    getEventsForContact, getGroupsForContact, getEncountersForContact,
    showToast
  } = useAppStore()

  const contact = contacts.find(c => c.id === id)
  const [activeTab, setActiveTab] = useState<Tab>('profile')
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showNoteDialog, setShowNoteDialog] = useState(false)
  const [editingNote, setEditingNote] = useState<EncounterNote | null>(null)
  const [icebreakers, setIcebreakers] = useState<IcebreakerTemplate[]>([])

  const contactEvents = contact ? getEventsForContact(contact.id) : []
  const contactGroups = contact ? getGroupsForContact(contact.id) : []
  const contactEncounters = contact ? getEncountersForContact(contact.id) : []

  useEffect(() => {
    db.getIcebreakers().then(all => {
      if (!contact) return
      // Match by tags + MBTI
      const relevant = all.filter(t => {
        if (!t.triggerTag) return true  // generic
        return contact.tags.includes(t.triggerTag) || contact.mbti === t.triggerTag
      })
      setIcebreakers(relevant)
    })
  }, [contact])

  if (!contact) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
        <p>Contact not found</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/contacts')}>
          Back to contacts
        </Button>
      </div>
    )
  }

  async function handleDelete() {
    await deleteContact(contact!.id)
    navigate('/contacts')
  }

  async function toggleFollowUp() {
    await saveContact({ ...contact!, followUpDone: !contact!.followUpDone })
  }

  const tabs: { key: Tab; label: string; icon: React.ReactNode }[] = [
    { key: 'profile', label: 'Profile', icon: <Star size={13} /> },
    { key: 'timeline', label: 'Timeline', icon: <Clock size={13} /> },
    { key: 'notes', label: `Notes (${contactEncounters.length})`, icon: <MessageCircle size={13} /> },
    { key: 'icebreakers', label: 'Icebreakers', icon: <Lightbulb size={13} /> },
  ]

  return (
    <div className="max-w-2xl mx-auto space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
        </Button>
        <div className="flex-1" />
        <Button variant="ghost" size="sm" onClick={() => navigate(`/contacts/${id}/edit`)}>
          <Edit size={13} /> Edit
        </Button>
        <Button variant="ghost" size="icon" onClick={() => setShowDeleteDialog(true)} className="text-destructive hover:text-destructive">
          <Trash2 size={14} />
        </Button>
      </div>

      {/* Hero */}
      <Card className="p-4">
        <div className="flex items-start gap-4">
          <Avatar src={contact.avatarUrl} name={contact.nickname} size="xl" />
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold truncate">{contact.nickname}</h1>
            {contact.displayName && contact.displayName !== contact.nickname && (
              <p className="text-sm text-muted-foreground">{contact.displayName}</p>
            )}
            <div className="flex flex-wrap gap-1.5 mt-2">
              {contact.mbti && <Badge variant="default">{contact.mbti}</Badge>}
              {contact.ageDisplay && <Badge variant="secondary">{contact.ageDisplay}</Badge>}
              {contact.location && (
                <Badge variant="secondary"><MapPin size={10} className="mr-0.5" />{contact.location}</Badge>
              )}
              {contactGroups.map(g => (
                <Badge key={g.id} style={{ background: g.colorTag + '33', color: g.colorTag }}>{g.name}</Badge>
              ))}
            </div>

            {/* Interest + score */}
            <div className="flex items-center gap-4 mt-3">
              <div>
                <div className="flex gap-0.5">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} size={14} className={s <= contact.interestLevel ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'} />
                  ))}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">Interest</div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-20 h-2 bg-secondary rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full', scoreBg(contact.relationshipScore))} style={{ width: `${contact.relationshipScore}%` }} />
                  </div>
                  <span className="text-xs font-medium">{scoreLabel(contact.relationshipScore)}</span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{contact.totalEncounters} meetings</div>
              </div>
            </div>
          </div>
        </div>

        {/* Follow-up */}
        {contact.followUpNote && (
          <div className="mt-3 flex items-start gap-2 p-2 bg-amber-500/10 rounded-lg border border-amber-500/20">
            <button onClick={toggleFollowUp} className="shrink-0 mt-0.5">
              {contact.followUpDone
                ? <CheckSquare size={15} className="text-emerald-400" />
                : <Square size={15} className="text-amber-400" />
              }
            </button>
            <span className={cn('text-sm flex-1', contact.followUpDone && 'line-through text-muted-foreground')}>
              {contact.followUpNote}
            </span>
          </div>
        )}
      </Card>

      {/* Tabs */}
      <div className="flex border-b border-border gap-1">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={cn(
              'flex items-center gap-1.5 px-3 py-2 text-sm font-medium border-b-2 transition-colors',
              activeTab === t.key
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'profile' && (
        <div className="space-y-3 animate-fade-in">
          {contact.personality && <InfoRow label="Personality" value={contact.personality} />}
          {contact.occupation && <InfoRow icon={<Briefcase size={13} />} label="Occupation" value={contact.occupation} />}
          {contact.appearanceNotes && <InfoRow label="Appearance" value={contact.appearanceNotes} />}
          {contact.notableQuotes && (
            <Card className="p-3">
              <div className="text-xs text-muted-foreground mb-1">Memorable Quotes</div>
              <blockquote className="text-sm italic border-l-2 border-primary/50 pl-3">{contact.notableQuotes}</blockquote>
            </Card>
          )}
          {contact.tags.length > 0 && (
            <Card className="p-3">
              <div className="text-xs text-muted-foreground mb-2">Tags & Interests</div>
              <div className="flex flex-wrap gap-1.5">
                {contact.tags.map(t => <Badge key={t} variant="default">{t}</Badge>)}
              </div>
            </Card>
          )}
          {(contact.kakaoId || contact.lineId || contact.instagramHandle) && (
            <Card className="p-3">
              <div className="text-xs text-muted-foreground mb-2">Social Handles</div>
              <div className="space-y-1">
                {contact.kakaoId && <InfoRow label="KakaoTalk" value={contact.kakaoId} />}
                {contact.lineId && <InfoRow label="LINE" value={contact.lineId} />}
                {contact.instagramHandle && <InfoRow label="Instagram" value={contact.instagramHandle} />}
              </div>
            </Card>
          )}
          {contact.firstMetDate && (
            <Card className="p-3">
              <div className="text-xs text-muted-foreground mb-1">First Met</div>
              <div className="text-sm">{formatDate(contact.firstMetDate)}</div>
            </Card>
          )}
        </div>
      )}

      {activeTab === 'timeline' && (
        <div className="space-y-2 animate-fade-in">
          {contactEvents.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No events linked yet</p>
          ) : (
            contactEvents.map(ev => {
              const g = groups.find(g => g.id === ev.groupId)
              const note = contactEncounters.find(n => n.eventId === ev.id)
              return (
                <Card key={ev.id} className="p-3">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: g?.colorTag ?? '#666' }} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium truncate">{ev.title}</span>
                        <span className="text-xs text-muted-foreground shrink-0">{formatDate(ev.eventDate)}</span>
                      </div>
                      {g && <div className="text-xs text-muted-foreground">{g.name}</div>}
                      {note && (
                        <div className="mt-1.5 text-xs text-muted-foreground bg-secondary/50 rounded p-2">
                          {note.mood && <span className="mr-1">{MOOD_LABELS[note.mood]?.emoji}</span>}
                          {note.noteText}
                        </div>
                      )}
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => navigate(`/events/${ev.id}`)}>
                      <ExternalLink size={12} />
                    </Button>
                  </div>
                </Card>
              )
            })
          )}
        </div>
      )}

      {activeTab === 'notes' && (
        <div className="space-y-3 animate-fade-in">
          <Button size="sm" onClick={() => { setEditingNote(null); setShowNoteDialog(true) }}>
            <Plus size={13} /> Add Note
          </Button>
          {contactEncounters.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No notes yet. Add one after your next meetup!</p>
          ) : (
            contactEncounters.map(note => {
              const ev = events.find(e => e.id === note.eventId)
              const mood = note.mood ? MOOD_LABELS[note.mood] : null
              return (
                <Card key={note.id} className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        {mood && <span title={mood.label} className={cn('text-sm', mood.color)}>{mood.emoji}</span>}
                        {ev && (
                          <button onClick={() => navigate(`/events/${ev.id}`)} className="text-xs text-primary hover:underline">
                            {ev.title}
                          </button>
                        )}
                        <span className="text-xs text-muted-foreground">{timeAgo(note.createdAt)}</span>
                      </div>
                      <p className="text-sm">{note.noteText}</p>
                      {note.topicsDiscussed.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {note.topicsDiscussed.map(t => <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>)}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="icon" onClick={() => { setEditingNote(note); setShowNoteDialog(true) }}>
                        <Edit size={12} />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => deleteEncounter(note.id)}>
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  </div>
                </Card>
              )
            })
          )}
        </div>
      )}

      {activeTab === 'icebreakers' && (
        <div className="space-y-2 animate-fade-in">
          <p className="text-sm text-muted-foreground">
            Conversation starters based on {contact.nickname}'s profile:
          </p>
          {icebreakers.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Add tags or MBTI to get personalized icebreakers
            </p>
          ) : (
            icebreakers.map(ib => (
              <Card key={ib.id} className="p-3 flex items-start gap-3">
                <Lightbulb size={14} className="text-yellow-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm">{ib.text}</p>
                  {ib.triggerTag && <div className="text-[10px] text-muted-foreground mt-1">#{ib.triggerTag}</div>}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Note dialog */}
      <NoteDialog
        open={showNoteDialog}
        onClose={() => setShowNoteDialog(false)}
        contactId={contact.id}
        events={contactEvents}
        note={editingNote}
        onSave={async (data) => {
          await saveEncounter(data)
          setShowNoteDialog(false)
        }}
      />

      {/* Delete confirm */}
      <Dialog open={showDeleteDialog} onClose={() => setShowDeleteDialog(false)} title="Delete Contact">
        <div className="p-4 space-y-4">
          <p className="text-sm">Are you sure you want to delete <strong>{contact.nickname}</strong>? This cannot be undone.</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}

function InfoRow({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 py-1.5 border-b border-border/50 last:border-0">
      {icon && <span className="text-muted-foreground mt-0.5 shrink-0">{icon}</span>}
      <div className="text-xs text-muted-foreground w-24 shrink-0">{label}</div>
      <div className="text-sm">{value}</div>
    </div>
  )
}

function NoteDialog({
  open, onClose, contactId, events, note, onSave
}: {
  open: boolean
  onClose: () => void
  contactId: string
  events: import('@/db/types').MeetupEvent[]
  note: EncounterNote | null
  onSave: (data: Omit<EncounterNote, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>
}) {
  const [text, setText] = useState('')
  const [mood, setMood] = useState<MoodTag | ''>('')
  const [eventId, setEventId] = useState('')
  const [topicInput, setTopicInput] = useState('')
  const [topics, setTopics] = useState<string[]>([])

  useEffect(() => {
    if (note) {
      setText(note.noteText)
      setMood(note.mood ?? '')
      setEventId(note.eventId ?? '')
      setTopics(note.topicsDiscussed)
    } else {
      setText(''); setMood(''); setEventId(''); setTopics([])
    }
  }, [note, open])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    await onSave({
      id: note?.id,
      contactId,
      noteText: text,
      mood: mood || undefined,
      eventId: eventId || undefined,
      topicsDiscussed: topics,
    })
  }

  function addTopic() {
    const t = topicInput.trim()
    if (t && !topics.includes(t)) setTopics(prev => [...prev, t])
    setTopicInput('')
  }

  return (
    <Dialog open={open} onClose={onClose} title={note ? 'Edit Note' : 'Add Encounter Note'}>
      <form onSubmit={handleSubmit} className="p-4 space-y-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Note *</label>
          <Textarea value={text} onChange={e => setText(e.target.value)} placeholder="What did you talk about?" required rows={3} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Mood</label>
            <Select value={mood} onChange={e => setMood(e.target.value as MoodTag)}>
              <option value="">No mood</option>
              {Object.entries(MOOD_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v.emoji} {v.label}</option>
              ))}
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Event</label>
            <Select value={eventId} onChange={e => setEventId(e.target.value)}>
              <option value="">No event</option>
              {events.map(e => <option key={e.id} value={e.id}>{e.title}</option>)}
            </Select>
          </div>
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Topics Discussed</label>
          <div className="flex flex-wrap gap-1 mb-2">
            {topics.map(t => (
              <span key={t} className="inline-flex items-center gap-1 bg-secondary text-xs rounded-full px-2 py-0.5">
                {t}
                <button type="button" onClick={() => setTopics(p => p.filter(x => x !== t))}><X size={9} /></button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={topicInput}
              onChange={e => setTopicInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTopic() } }}
              placeholder="work, travel, music…"
              className="flex-1"
            />
            <Button type="button" variant="secondary" size="sm" onClick={addTopic}>Add</Button>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save Note</Button>
        </div>
      </form>
    </Dialog>
  )
}
