import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, LayoutGrid, List, Star, Filter } from 'lucide-react'
import { useAppStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import { Select } from '@/components/ui/select'
import { Card } from '@/components/ui/card'
import { scoreBg, cn, MBTI_TYPES, scoreLabel } from '@/lib/utils'
import type { Contact } from '@/db/types'

type SortKey = 'score' | 'name' | 'interest' | 'recent'

export function ContactsPage() {
  const navigate = useNavigate()
  const { groups, getFilteredContacts, activeGroupFilter } = useAppStore()
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [sort, setSort] = useState<SortKey>('score')
  const [filterInterest, setFilterInterest] = useState(0)
  const [filterMbti, setFilterMbti] = useState('')

  let contacts = getFilteredContacts()

  // Extra filters
  if (filterInterest > 0) contacts = contacts.filter(c => c.interestLevel >= filterInterest)
  if (filterMbti) contacts = contacts.filter(c => c.mbti === filterMbti)

  // Sort
  contacts = [...contacts].sort((a, b) => {
    switch (sort) {
      case 'name': return a.nickname.localeCompare(b.nickname)
      case 'interest': return b.interestLevel - a.interestLevel
      case 'recent': return b.createdAt.localeCompare(a.createdAt)
      default: return b.relationshipScore - a.relationshipScore
    }
  })

  const activeGroup = groups.find(g => g.id === activeGroupFilter)

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Contacts</h1>
          <p className="text-sm text-muted-foreground">
            {contacts.length} {activeGroup ? `in ${activeGroup.name}` : 'total'}
          </p>
        </div>
        <Button size="sm" onClick={() => navigate('/contacts/new')}>
          <Plus size={14} /> Add Contact
        </Button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-md border border-border overflow-hidden">
          <button
            className={cn('px-3 py-1.5 text-sm transition-colors', view === 'grid' ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/50')}
            onClick={() => setView('grid')}
          >
            <LayoutGrid size={14} />
          </button>
          <button
            className={cn('px-3 py-1.5 text-sm transition-colors', view === 'list' ? 'bg-secondary text-foreground' : 'text-muted-foreground hover:bg-secondary/50')}
            onClick={() => setView('list')}
          >
            <List size={14} />
          </button>
        </div>

        <Select value={sort} onChange={e => setSort(e.target.value as SortKey)} className="w-36 h-8 text-xs">
          <option value="score">By Closeness</option>
          <option value="interest">By Interest</option>
          <option value="name">By Name</option>
          <option value="recent">Most Recent</option>
        </Select>

        <Select value={filterInterest.toString()} onChange={e => setFilterInterest(+e.target.value)} className="w-32 h-8 text-xs">
          <option value="0">All Interest</option>
          <option value="4">⭐⭐⭐⭐+</option>
          <option value="3">⭐⭐⭐+</option>
          <option value="2">⭐⭐+</option>
        </Select>

        <Select value={filterMbti} onChange={e => setFilterMbti(e.target.value)} className="w-28 h-8 text-xs">
          <option value="">All MBTI</option>
          {MBTI_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </Select>

        {(filterInterest > 0 || filterMbti) && (
          <Button variant="ghost" size="sm" onClick={() => { setFilterInterest(0); setFilterMbti('') }}>
            Clear filters
          </Button>
        )}
      </div>

      {/* Contacts */}
      {contacts.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-muted-foreground">No contacts found</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => navigate('/contacts/new')}>
            Add your first contact
          </Button>
        </Card>
      ) : view === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
          {contacts.map(c => <ContactCard key={c.id} contact={c} onClick={() => navigate(`/contacts/${c.id}`)} />)}
        </div>
      ) : (
        <div className="space-y-1">
          {contacts.map(c => <ContactRow key={c.id} contact={c} onClick={() => navigate(`/contacts/${c.id}`)} />)}
        </div>
      )}
    </div>
  )
}

function ContactCard({ contact: c, onClick }: { contact: Contact; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center gap-2 p-3 rounded-xl bg-card border border-border hover:border-primary/40 hover:bg-secondary/50 transition-all text-center group"
    >
      <div className="relative">
        <Avatar src={c.avatarUrl} name={c.nickname} size="lg" />
        {c.interestLevel >= 4 && (
          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-yellow-400 flex items-center justify-center">
            <Star size={10} className="text-yellow-900 fill-yellow-900" />
          </div>
        )}
      </div>

      <div className="w-full">
        <div className="font-medium text-sm truncate">{c.nickname}</div>
        {c.displayName && c.displayName !== c.nickname && (
          <div className="text-xs text-muted-foreground truncate">{c.displayName}</div>
        )}
        {c.mbti && <div className="text-xs text-primary/80">{c.mbti}</div>}
        {c.location && <div className="text-xs text-muted-foreground truncate">{c.location}</div>}
      </div>

      <div className="w-full">
        <div className="flex justify-center mb-1">
          {[1,2,3,4,5].map(s => (
            <Star key={s} size={9} className={s <= c.interestLevel ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'} />
          ))}
        </div>
        <div className="h-1 bg-secondary rounded-full overflow-hidden">
          <div className={cn('h-full rounded-full transition-all', scoreBg(c.relationshipScore))} style={{ width: `${c.relationshipScore}%` }} />
        </div>
        <div className="text-[10px] text-muted-foreground mt-0.5">{scoreLabel(c.relationshipScore)}</div>
      </div>
    </button>
  )
}

function ContactRow({ contact: c, onClick }: { contact: Contact; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 p-3 rounded-lg bg-card border border-border hover:border-primary/40 hover:bg-secondary/30 transition-all text-left"
    >
      <Avatar src={c.avatarUrl} name={c.nickname} size="sm" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{c.nickname}</span>
          {c.mbti && <Badge variant="outline" className="text-[10px] px-1.5 py-0">{c.mbti}</Badge>}
        </div>
        <div className="text-xs text-muted-foreground truncate">
          {[c.ageDisplay, c.location, c.occupation].filter(Boolean).join(' · ')}
        </div>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex">
          {[1,2,3,4,5].map(s => (
            <Star key={s} size={10} className={s <= c.interestLevel ? 'text-yellow-400 fill-yellow-400' : 'text-muted-foreground'} />
          ))}
        </div>
        <div className="w-16">
          <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
            <div className={cn('h-full rounded-full', scoreBg(c.relationshipScore))} style={{ width: `${c.relationshipScore}%` }} />
          </div>
          <div className="text-[10px] text-muted-foreground mt-0.5 text-right">{scoreLabel(c.relationshipScore)}</div>
        </div>
      </div>
    </button>
  )
}
