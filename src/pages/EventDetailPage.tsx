import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Edit, Trash2, Plus, UserPlus, Users, MapPin, CalendarDays, X } from 'lucide-react'
import { useAppStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { EventFormDialog } from './EventsPage'
import { formatDate, isFuture, daysUntil } from '@/lib/utils'
import type { Contact } from '@/db/types'

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const {
    events, groups, contacts, attendances,
    deleteEvent, addAttendance, removeAttendance,
    getContactsForEvent, showToast
  } = useAppStore()

  const [showEditForm, setShowEditForm] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showAddAttendee, setShowAddAttendee] = useState(false)
  const [search, setSearch] = useState('')

  const event = events.find(e => e.id === id)
  if (!event) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
        <p>Event not found</p>
        <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/events')}>
          Back to events
        </Button>
      </div>
    )
  }

  const group = groups.find(g => g.id === event.groupId)
  const attendees = getContactsForEvent(event.id)
  const future = isFuture(event.eventDate)

  const notAttending = contacts.filter(c => !attendees.find(a => a.id === c.id))
  const filtered = notAttending.filter(c =>
    !search || c.nickname.toLowerCase().includes(search.toLowerCase())
  )

  async function handleDelete() {
    await deleteEvent(event!.id)
    navigate('/events')
  }

  async function handleAddAttendee(contact: Contact) {
    await addAttendance(event!.id, contact.id)
    showToast(`${contact.nickname} added to this event`)
  }

  async function handleRemoveAttendee(contactId: string) {
    const att = attendances.find(a => a.eventId === event!.id && a.contactId === contactId)
    if (att) await removeAttendance(att.id)
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
        </Button>
        <div className="flex-1" />
        <Button variant="ghost" size="sm" onClick={() => setShowEditForm(true)}>
          <Edit size={13} /> Edit
        </Button>
        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => setShowDeleteDialog(true)}>
          <Trash2 size={14} />
        </Button>
      </div>

      {/* Event card */}
      <Card className="p-4">
        <div className="flex items-start gap-3">
          <div className="w-1 h-16 rounded-full shrink-0" style={{ background: group?.colorTag ?? '#666' }} />
          <div className="flex-1">
            <h1 className="text-xl font-bold">{event.title}</h1>
            {group && (
              <Badge className="mt-1" style={{ background: group.colorTag + '33', color: group.colorTag }}>
                {group.name}
              </Badge>
            )}
            <div className="flex flex-wrap gap-3 mt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5"><CalendarDays size={13} />{formatDate(event.eventDate)}</span>
              {event.locationName && <span className="flex items-center gap-1.5"><MapPin size={13} />{event.locationName}</span>}
            </div>
            {event.notes && <p className="text-sm mt-2 text-muted-foreground">{event.notes}</p>}
          </div>
          {future && (
            <div className="text-right shrink-0">
              <div className="text-3xl font-bold text-primary">{daysUntil(event.eventDate)}</div>
              <div className="text-xs text-muted-foreground">days away</div>
            </div>
          )}
        </div>
      </Card>

      {/* Attendees */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2"><Users size={14} /> Attendees ({attendees.length})</span>
            <Button size="sm" variant="secondary" onClick={() => setShowAddAttendee(true)}>
              <UserPlus size={13} /> Add
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {attendees.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm text-muted-foreground mb-3">No attendees yet</p>
              <Button size="sm" onClick={() => setShowAddAttendee(true)}>
                <Plus size={13} /> Add attendees
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {attendees.map(c => (
                <div key={c.id} className="relative group">
                  <button
                    onClick={() => navigate(`/contacts/${c.id}`)}
                    className="w-full flex flex-col items-center gap-1.5 p-2 rounded-lg hover:bg-secondary transition-colors"
                  >
                    <Avatar src={c.avatarUrl} name={c.nickname} size="md" />
                    <span className="text-xs font-medium text-center truncate w-full">{c.nickname}</span>
                    {c.mbti && <span className="text-[10px] text-muted-foreground">{c.mbti}</span>}
                  </button>
                  <button
                    onClick={() => handleRemoveAttendee(c.id)}
                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-destructive/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X size={10} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add attendee dialog */}
      <Dialog open={showAddAttendee} onClose={() => setShowAddAttendee(false)} title="Add Attendees">
        <div className="p-4 space-y-3">
          <Input
            placeholder="Search contacts…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="max-h-72 overflow-y-auto space-y-1">
            {filtered.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                {contacts.length === 0 ? 'No contacts yet — add some first' : 'All contacts already added'}
              </p>
            )}
            {filtered.map(c => (
              <button
                key={c.id}
                onClick={() => handleAddAttendee(c)}
                className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-secondary transition-colors text-left"
              >
                <Avatar src={c.avatarUrl} name={c.nickname} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{c.nickname}</div>
                  <div className="text-xs text-muted-foreground">
                    {[c.ageDisplay, c.location].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <Plus size={14} className="text-muted-foreground shrink-0" />
              </button>
            ))}
          </div>
          <div className="flex justify-between items-center">
            <Button variant="ghost" size="sm" onClick={() => navigate('/contacts/new')}>
              Create new contact
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowAddAttendee(false)}>Done</Button>
          </div>
        </div>
      </Dialog>

      {/* Edit event */}
      <EventFormDialog open={showEditForm} onClose={() => setShowEditForm(false)} event={event} />

      {/* Delete confirm */}
      <Dialog open={showDeleteDialog} onClose={() => setShowDeleteDialog(false)} title="Delete Event">
        <div className="p-4 space-y-4">
          <p className="text-sm">Are you sure you want to delete <strong>{event.title}</strong>?</p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
