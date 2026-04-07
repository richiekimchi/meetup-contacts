import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, CalendarDays, MapPin, Users, ChevronRight } from 'lucide-react'
import { useAppStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { formatDate, isFuture, daysUntil, GROUP_COLORS, uid } from '@/lib/utils'
import type { MeetupEvent } from '@/db/types'

export function EventsPage() {
  const navigate = useNavigate()
  const { events, groups, activeGroupFilter, saveEvent, getContactsForEvent } = useAppStore()
  const [showForm, setShowForm] = useState(false)

  let displayEvents = activeGroupFilter
    ? events.filter(e => e.groupId === activeGroupFilter)
    : events

  displayEvents = [...displayEvents].sort((a, b) => a.eventDate.localeCompare(b.eventDate))

  const upcoming = displayEvents.filter(e => isFuture(e.eventDate))
  const past = displayEvents.filter(e => !isFuture(e.eventDate)).reverse()

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Events</h1>
          <p className="text-sm text-muted-foreground">{events.length} total events</p>
        </div>
        <Button size="sm" onClick={() => setShowForm(true)}>
          <Plus size={14} /> Add Event
        </Button>
      </div>

      {events.length === 0 && (
        <Card className="p-10 text-center">
          <CalendarDays size={40} className="mx-auto text-muted-foreground mb-3" />
          <h3 className="font-semibold mb-1">No events yet</h3>
          <p className="text-sm text-muted-foreground mb-4">Add your monthly meetup events here</p>
          <Button size="sm" onClick={() => setShowForm(true)}>Create first event</Button>
        </Card>
      )}

      {upcoming.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Upcoming</h2>
          <div className="space-y-2">
            {upcoming.map(ev => <EventCard key={ev.id} event={ev} onClick={() => navigate(`/events/${ev.id}`)} />)}
          </div>
        </section>
      )}

      {past.length > 0 && (
        <section>
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Past Events</h2>
          <div className="space-y-2">
            {past.map(ev => <EventCard key={ev.id} event={ev} onClick={() => navigate(`/events/${ev.id}`)} />)}
          </div>
        </section>
      )}

      <EventFormDialog open={showForm} onClose={() => setShowForm(false)} />
    </div>
  )
}

function EventCard({ event: ev, onClick }: { event: MeetupEvent; onClick: () => void }) {
  const { groups, getContactsForEvent } = useAppStore()
  const group = groups.find(g => g.id === ev.groupId)
  const attendees = getContactsForEvent(ev.id)
  const future = isFuture(ev.eventDate)

  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 rounded-lg bg-card border border-border hover:border-primary/40 hover:bg-secondary/30 transition-all text-left"
    >
      <div className="w-1 h-12 rounded-full shrink-0" style={{ background: group?.colorTag ?? '#666' }} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="font-medium text-sm truncate">{ev.title}</span>
          {future && daysUntil(ev.eventDate) <= 7 && (
            <Badge className="bg-amber-500/20 text-amber-400 text-[10px]">Soon!</Badge>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><CalendarDays size={10} />{formatDate(ev.eventDate)}</span>
          {ev.locationName && <span className="flex items-center gap-1"><MapPin size={10} />{ev.locationName}</span>}
          {attendees.length > 0 && <span className="flex items-center gap-1"><Users size={10} />{attendees.length}</span>}
        </div>
        {group && <div className="text-[10px] mt-0.5" style={{ color: group.colorTag }}>{group.name}</div>}
      </div>
      <div className="text-right shrink-0">
        {future ? (
          <>
            <div className="text-lg font-bold text-primary">{daysUntil(ev.eventDate)}</div>
            <div className="text-[10px] text-muted-foreground">days</div>
          </>
        ) : (
          <span className="text-xs text-muted-foreground">Past</span>
        )}
        <ChevronRight size={14} className="text-muted-foreground ml-auto mt-1" />
      </div>
    </button>
  )
}

export function EventFormDialog({
  open, onClose, event
}: {
  open: boolean
  onClose: () => void
  event?: MeetupEvent
}) {
  const { groups, saveEvent } = useAppStore()
  const [form, setForm] = useState({
    title: event?.title ?? '',
    groupId: event?.groupId ?? (groups[0]?.id ?? ''),
    eventDate: event?.eventDate ?? new Date().toISOString().slice(0, 10),
    locationName: event?.locationName ?? '',
    locationAddress: event?.locationAddress ?? '',
    notes: event?.notes ?? '',
    reminderSet: event?.reminderSet ?? false,
  })

  useEffect(() => {
    if (event) {
      setForm({
        title: event.title,
        groupId: event.groupId,
        eventDate: event.eventDate.slice(0, 10),
        locationName: event.locationName ?? '',
        locationAddress: event.locationAddress ?? '',
        notes: event.notes ?? '',
        reminderSet: event.reminderSet,
      })
    } else {
      setForm(f => ({ ...f, groupId: groups[0]?.id ?? '', title: '' }))
    }
  }, [event, open])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await saveEvent({
      id: event?.id,
      ...form,
      eventDate: new Date(form.eventDate).toISOString(),
    })
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} title={event ? 'Edit Event' : 'New Event'}>
      <form onSubmit={handleSubmit} className="p-4 space-y-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Event Name *</label>
          <Input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Monthly meetup name" required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Group</label>
            <Select value={form.groupId} onChange={e => setForm(f => ({ ...f, groupId: e.target.value }))}>
              {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              {groups.length === 0 && <option value="">No groups yet</option>}
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Date *</label>
            <Input type="date" value={form.eventDate} onChange={e => setForm(f => ({ ...f, eventDate: e.target.value }))} required />
          </div>
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Venue Name</label>
          <Input value={form.locationName} onChange={e => setForm(f => ({ ...f, locationName: e.target.value }))} placeholder="e.g. 강남 카페 이름" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Notes</label>
          <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any details about this meetup..." rows={2} />
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">{event ? 'Save Changes' : 'Create Event'}</Button>
        </div>
      </form>
    </Dialog>
  )
}

