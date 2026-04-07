import { useState } from 'react'
import { Upload, FileJson, AlertCircle, CheckCircle, Plus } from 'lucide-react'
import { useAppStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar } from '@/components/ui/avatar'
import type { Contact } from '@/db/types'
import * as db from '@/db/database'

interface ImportedPerson {
  nickname: string
  birth_year?: number
  age_display?: string
  location?: string
  avatar_url?: string
  occupation?: string
  mbti?: string
  tags?: string[]
  group?: string   // BAND attendance slot e.g. "1차", "1차+2차", "운영진"
}

const MBTI_SET = new Set([
  'intj','intp','entj','entp','infj','infp','enfj','enfp',
  'istj','isfj','estj','esfj','istp','isfp','estp','esfp'
])

function normalisePerson(p: ImportedPerson): ImportedPerson {
  // Split tags into real tags vs MBTI
  const rawTags = p.tags ?? []
  const detectedMbti = rawTags.find(t => MBTI_SET.has(t.toLowerCase()))
  const cleanTags = rawTags.filter(t => !MBTI_SET.has(t.toLowerCase()))

  // Convert group slot → tag so it's searchable/visible
  if (p.group) cleanTags.push(p.group)

  return {
    ...p,
    mbti: p.mbti ?? (detectedMbti ? detectedMbti.toUpperCase() : undefined),
    tags: cleanTags,
  }
}

export function ImportPage() {
  const { groups, contacts, addMembership, refreshContacts, showToast } = useAppStore()
  const [raw, setRaw] = useState('')
  const [parsed, setParsed] = useState<ImportedPerson[]>([])
  const [parseError, setParseError] = useState('')
  const [targetGroupId, setTargetGroupId] = useState(groups[0]?.id ?? '')
  const [importing, setImporting] = useState(false)
  const [done, setDone] = useState(false)

  function handleParse() {
    setParseError('')
    setParsed([])
    setDone(false)
    try {
      let data = JSON.parse(raw)
      if (!Array.isArray(data)) data = [data]
      if (!data.every((d: unknown) => typeof d === 'object' && d !== null && 'nickname' in d)) {
        throw new Error('Each item must have at least a "nickname" field')
      }
      setParsed(data.map(normalisePerson))
    } catch (err) {
      setParseError((err as Error).message)
    }
  }

  async function handleImport() {
    setImporting(true)
    let created = 0
    let skipped = 0

    for (const p of parsed) {
      const existing = contacts.find(c =>
        c.nickname.toLowerCase() === p.nickname.toLowerCase()
      )
      if (existing) {
        // Add group membership if not already there
        if (targetGroupId) await addMembership(existing.id, targetGroupId)
        skipped++
        continue
      }

      const contact: Omit<Contact, 'id' | 'createdAt' | 'updatedAt'> = {
        nickname: p.nickname,
        birthYear: p.birth_year,
        ageDisplay: p.age_display,
        location: p.location,
        avatarUrl: p.avatar_url,
        occupation: p.occupation,
        mbti: p.mbti,
        tags: p.tags ?? [],
        interestLevel: 0,
        followUpDone: false,
        relationshipScore: 0,
        totalEncounters: 0,
      }

      const saved = await db.saveContact(contact)
      if (targetGroupId) await addMembership(saved.id, targetGroupId)
      created++
    }

    setImporting(false)
    await refreshContacts()
    setDone(true)
    showToast(`Imported ${created} new contacts, ${skipped} already existed`)
  }

  const template = JSON.stringify([
    { nickname: "산악인곰돌이", birth_year: 1975, age_display: "40대", location: "서울 강남", avatar_url: "", tags: ["hiking", "travel"] },
    { nickname: "책읽는호랑이", birth_year: 1980, location: "인천", mbti: "INFP", tags: ["books", "music"] }
  ], null, 2)

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Import Contacts</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Paste a JSON roster from NAVER BAND or any source
        </p>
      </div>

      {/* Instructions */}
      <Card>
        <CardHeader><CardTitle className="text-sm">JSON Format</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Paste an array of people. Only <code className="bg-secondary px-1 rounded">nickname</code> is required. All other fields are optional.
          </p>
          <pre className="text-xs bg-secondary rounded-md p-3 overflow-x-auto text-green-400 whitespace-pre-wrap">{template}</pre>
          <Button variant="outline" size="sm" onClick={() => { setRaw(template); setParsed([]); setDone(false) }}>
            Load example
          </Button>
        </CardContent>
      </Card>

      {/* Target group */}
      {groups.length > 0 && (
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Add to Group</label>
          <Select value={targetGroupId} onChange={e => setTargetGroupId(e.target.value)} className="w-64">
            <option value="">No group</option>
            {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
        </div>
      )}

      {/* Paste area */}
      <div className="space-y-2">
        <label className="text-xs text-muted-foreground block">Paste JSON here</label>
        <Textarea
          value={raw}
          onChange={e => { setRaw(e.target.value); setParsed([]); setDone(false) }}
          placeholder='[{"nickname": "...", "location": "...", ...}]'
          rows={10}
          className="font-mono text-xs"
        />
        {parseError && (
          <div className="flex items-center gap-2 text-destructive text-sm">
            <AlertCircle size={14} /> {parseError}
          </div>
        )}
        <Button onClick={handleParse} disabled={!raw.trim()} variant="secondary">
          <FileJson size={14} /> Parse JSON
        </Button>
      </div>

      {/* Preview */}
      {parsed.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-sm">
              <span>Preview ({parsed.length} people)</span>
              {done ? (
                <span className="flex items-center gap-1 text-emerald-400 text-xs">
                  <CheckCircle size={12} /> Done!
                </span>
              ) : (
                <Button size="sm" onClick={handleImport} disabled={importing}>
                  {importing ? 'Importing…' : <><Plus size={12} /> Import All</>}
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {parsed.map((p, i) => {
                const exists = contacts.find(c => c.nickname.toLowerCase() === p.nickname.toLowerCase())
                return (
                  <div key={i} className="flex items-center gap-3 p-2 rounded-md bg-secondary/50">
                    <Avatar name={p.nickname} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium flex items-center gap-2">
                        {p.nickname}
                        {exists && <Badge variant="secondary" className="text-[10px]">Already exists</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {[p.age_display, p.location, p.mbti].filter(Boolean).join(' · ')}
                      </div>
                    </div>
                    {p.tags && p.tags.length > 0 && (
                      <div className="flex gap-1">
                        {p.tags.slice(0, 2).map(t => <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>)}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* NAVER BAND tip */}
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <Upload size={18} className="text-primary shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-medium mb-1">Getting data from NAVER BAND</div>
              <div className="text-xs text-muted-foreground space-y-1">
                <p>1. Go to your BAND group's event/schedule page</p>
                <p>2. Note each member's nickname, birth year, and location from their profiles</p>
                <p>3. Format as JSON and paste above</p>
                <p className="text-primary/80 mt-2">
                  A Chrome extension for automatic scraping is coming in Phase 2!
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
