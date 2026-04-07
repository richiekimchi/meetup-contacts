import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, Users, MessageSquarePlus, Clock, ChevronRight, Star, AlertCircle } from 'lucide-react'
import { useAppStore } from '@/store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { formatDate, daysUntil, daysSince, scoreLabel, scoreBg, cn } from '@/lib/utils'

export function DashboardPage() {
  const navigate = useNavigate()
  const { groups, contacts, events, getNextEvent, getContactsForEvent, getGroupsForContact } = useAppStore()
  const nextEvent = getNextEvent()
  const nextEventContacts = nextEvent ? getContactsForEvent(nextEvent.id) : []
  const nextGroup = nextEvent ? groups.find(g => g.id === nextEvent.groupId) : undefined

  // Contacts with pending follow-ups
  const followUps = contacts.filter(c => c.followUpNote && !c.followUpDone)

  // "Haven't seen" — contacts with encounters but not seen in 60+ days
  const haventSeen = contacts.filter(c => {
    if (!c.firstMetDate) return false
    return daysSince(c.updatedAt) >= 60 && c.totalEncounters > 0
  }).slice(0, 4)

  // Recently added contacts (no first met date yet — manual entries)
  const recentContacts = [...contacts]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6)

  const upcomingEvents = events
    .filter(e => e.eventDate >= new Date().toISOString())
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
    .slice(0, 5)

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Your meetup overview</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Total Contacts', value: contacts.length, icon: Users, color: 'text-primary' },
          { label: 'Groups', value: groups.length, icon: Users, color: 'text-emerald-400' },
          { label: 'Upcoming Events', value: upcomingEvents.length, icon: CalendarDays, color: 'text-blue-400' },
          { label: 'Follow-ups', value: followUps.length, icon: MessageSquarePlus, color: 'text-amber-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="p-4">
            <div className="flex items-center gap-3">
              <Icon size={18} className={color} />
              <div>
                <div className="text-2xl font-bold">{value}</div>
                <div className="text-xs text-muted-foreground">{label}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Next event */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <CalendarDays size={15} className="text-primary" />
              Next Meetup
            </CardTitle>
          </CardHeader>
          <CardContent>
            {nextEvent ? (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{nextEvent.title}</div>
                    {nextGroup && (
                      <Badge className="mt-1" style={{ background: nextGroup.colorTag + '33', color: nextGroup.colorTag }}>
                        {nextGroup.name}
                      </Badge>
                    )}
                    <div className="text-sm text-muted-foreground mt-1">
                      {formatDate(nextEvent.eventDate)}
                      {nextEvent.locationName && ` · ${nextEvent.locationName}`}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-bold text-primary">{daysUntil(nextEvent.eventDate)}</div>
                    <div className="text-xs text-muted-foreground">days away</div>
                  </div>
                </div>

                {/* Who's coming */}
                {nextEventContacts.length > 0 ? (
                  <div>
                    <div className="text-xs text-muted-foreground mb-2">
                      {nextEventContacts.length} attending:
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {nextEventContacts.slice(0, 8).map(c => (
                        <button
                          key={c.id}
                          onClick={() => navigate(`/contacts/${c.id}`)}
                          className="flex flex-col items-center gap-1 hover:opacity-80 transition-opacity"
                        >
                          <Avatar src={c.avatarUrl} name={c.nickname} size="sm" />
                          <span className="text-[10px] text-muted-foreground max-w-[50px] truncate">{c.nickname}</span>
                        </button>
                      ))}
                      {nextEventContacts.length > 8 && (
                        <div className="flex flex-col items-center gap-1">
                          <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-xs font-medium">
                            +{nextEventContacts.length - 8}
                          </div>
                          <span className="text-[10px] text-muted-foreground">more</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No attendees added yet.{' '}
                    <button className="text-primary underline" onClick={() => navigate(`/events/${nextEvent.id}`)}>
                      Add them →
                    </button>
                  </p>
                )}

                <Button variant="outline" size="sm" className="w-full" onClick={() => navigate(`/events/${nextEvent.id}`)}>
                  View event details <ChevronRight size={14} />
                </Button>
              </div>
            ) : (
              <div className="text-center py-6">
                <CalendarDays size={32} className="mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No upcoming events</p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/events')}>
                  Add an event
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming events list */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Clock size={15} className="text-blue-400" />
              All Upcoming Events
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No events scheduled</p>
            ) : (
              upcomingEvents.map(ev => {
                const g = groups.find(g => g.id === ev.groupId)
                return (
                  <button
                    key={ev.id}
                    onClick={() => navigate(`/events/${ev.id}`)}
                    className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-secondary transition-colors text-left"
                  >
                    <div className="w-2 h-2 rounded-full shrink-0" style={{ background: g?.colorTag ?? '#666' }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{ev.title}</div>
                      <div className="text-xs text-muted-foreground">{formatDate(ev.eventDate)}</div>
                    </div>
                    <div className="text-xs text-muted-foreground shrink-0">
                      {daysUntil(ev.eventDate)}d
                    </div>
                  </button>
                )
              })
            )}
            <Button variant="ghost" size="sm" className="w-full mt-1" onClick={() => navigate('/events')}>
              View all events <ChevronRight size={14} />
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Follow-up reminders */}
        {followUps.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <MessageSquarePlus size={15} className="text-amber-400" />
                Follow-up Reminders
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {followUps.slice(0, 5).map(c => (
                <button
                  key={c.id}
                  onClick={() => navigate(`/contacts/${c.id}`)}
                  className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-secondary transition-colors text-left"
                >
                  <Avatar src={c.avatarUrl} name={c.nickname} size="xs" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{c.nickname}</div>
                    <div className="text-xs text-muted-foreground truncate">{c.followUpNote}</div>
                  </div>
                  <ChevronRight size={14} className="text-muted-foreground shrink-0" />
                </button>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Haven't seen */}
        {haventSeen.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <AlertCircle size={15} className="text-orange-400" />
                Haven't Seen in 60+ Days
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {haventSeen.map(c => (
                <button
                  key={c.id}
                  onClick={() => navigate(`/contacts/${c.id}`)}
                  className="w-full flex items-center gap-3 p-2 rounded-md hover:bg-secondary transition-colors text-left"
                >
                  <Avatar src={c.avatarUrl} name={c.nickname} size="xs" />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium">{c.nickname}</div>
                    <div className="text-xs text-muted-foreground">
                      Last seen ~{daysSince(c.updatedAt)} days ago
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-muted-foreground shrink-0" />
                </button>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Recent contacts */}
        {contacts.length > 0 && (
          <Card className={followUps.length > 0 && haventSeen.length > 0 ? 'md:col-span-2' : ''}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Star size={15} className="text-yellow-400" />
                All Contacts
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {recentContacts.map(c => (
                  <button
                    key={c.id}
                    onClick={() => navigate(`/contacts/${c.id}`)}
                    className="flex flex-col items-center gap-2 p-2 rounded-lg hover:bg-secondary transition-colors"
                  >
                    <Avatar src={c.avatarUrl} name={c.nickname} size="md" />
                    <span className="text-xs text-center font-medium truncate w-full">{c.nickname}</span>
                    <div className="flex">
                      {[1,2,3,4,5].map(s => (
                        <Star key={s} size={8} className={s <= c.interestLevel ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'} />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
              <Button variant="ghost" size="sm" className="w-full mt-3" onClick={() => navigate('/contacts')}>
                View all contacts <ChevronRight size={14} />
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Empty state */}
        {contacts.length === 0 && (
          <Card className="md:col-span-2">
            <CardContent className="text-center py-10">
              <Users size={40} className="mx-auto text-muted-foreground mb-3" />
              <h3 className="font-semibold mb-1">No contacts yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Start by adding your meetup groups, then create events and add attendees.
              </p>
              <div className="flex justify-center gap-3">
                <Button variant="outline" size="sm" onClick={() => navigate('/settings')}>
                  Add Groups
                </Button>
                <Button size="sm" onClick={() => navigate('/contacts/new')}>
                  Add Contact
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
