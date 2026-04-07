import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Plus, X } from 'lucide-react'
import { useAppStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MBTI_TYPES, GROUP_COLORS, uid } from '@/lib/utils'
import type { Contact } from '@/db/types'

const currentYear = new Date().getFullYear()

export function ContactFormPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { contacts, groups, saveContact, showToast } = useAppStore()
  const isEdit = !!id

  const existing = contacts.find(c => c.id === id)

  const [form, setForm] = useState<Partial<Contact>>({
    nickname: '',
    displayName: '',
    birthYear: undefined,
    ageDisplay: '',
    location: '',
    avatarUrl: '',
    personality: '',
    mbti: '',
    occupation: '',
    appearanceNotes: '',
    notableQuotes: '',
    tags: [],
    interestLevel: 0,
    followUpNote: '',
    followUpDone: false,
    kakaoId: '',
    lineId: '',
    instagramHandle: '',
    relationshipScore: 0,
    totalEncounters: 0,
  })

  const [tagInput, setTagInput] = useState('')

  useEffect(() => {
    if (existing) setForm(existing)
  }, [existing])

  function set(key: keyof Contact, value: unknown) {
    setForm(f => ({ ...f, [key]: value }))
  }

  function addTag() {
    const t = tagInput.trim().toLowerCase()
    if (!t) return
    if (!(form.tags ?? []).includes(t)) {
      set('tags', [...(form.tags ?? []), t])
    }
    setTagInput('')
  }

  function removeTag(t: string) {
    set('tags', (form.tags ?? []).filter(x => x !== t))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.nickname?.trim()) {
      showToast('Nickname is required', 'error')
      return
    }
    await saveContact({
      ...form as Omit<Contact, 'id' | 'createdAt' | 'updatedAt'>,
      id: existing?.id,
      nickname: form.nickname!.trim(),
      tags: form.tags ?? [],
      interestLevel: (form.interestLevel ?? 0) as Contact['interestLevel'],
      followUpDone: form.followUpDone ?? false,
      relationshipScore: form.relationshipScore ?? 0,
      totalEncounters: form.totalEncounters ?? 0,
    })
    navigate(existing ? `/contacts/${existing.id}` : '/contacts')
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} />
        </Button>
        <h1 className="text-xl font-bold">{isEdit ? 'Edit Contact' : 'New Contact'}</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Basic info */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Basic Info</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Nickname *</label>
                <Input value={form.nickname ?? ''} onChange={e => set('nickname', e.target.value)} placeholder="e.g. 산악인곰돌이" required />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">My name for them</label>
                <Input value={form.displayName ?? ''} onChange={e => set('displayName', e.target.value)} placeholder="Optional personal label" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Birth Year</label>
                <Input
                  type="number"
                  value={form.birthYear ?? ''}
                  onChange={e => set('birthYear', e.target.value ? +e.target.value : undefined)}
                  placeholder={`e.g. ${currentYear - 45}`}
                  min={1940} max={currentYear}
                />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Age Display</label>
                <Input value={form.ageDisplay ?? ''} onChange={e => set('ageDisplay', e.target.value)} placeholder="e.g. 40대 or 1975년생" />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Location</label>
              <Input value={form.location ?? ''} onChange={e => set('location', e.target.value)} placeholder="e.g. 서울 강남구" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Profile Photo URL</label>
              <Input value={form.avatarUrl ?? ''} onChange={e => set('avatarUrl', e.target.value)} placeholder="Paste image URL" />
            </div>
          </CardContent>
        </Card>

        {/* Personal observations */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Personal Observations</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">MBTI</label>
                <Select value={form.mbti ?? ''} onChange={e => set('mbti', e.target.value)}>
                  <option value="">Not known</option>
                  {MBTI_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </Select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Occupation</label>
                <Input value={form.occupation ?? ''} onChange={e => set('occupation', e.target.value)} placeholder="e.g. 의사, 교사, 프리랜서" />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Personality</label>
              <Input value={form.personality ?? ''} onChange={e => set('personality', e.target.value)} placeholder="e.g. 밝고 사교적, 조용하지만 깊음" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Appearance Notes</label>
              <Textarea value={form.appearanceNotes ?? ''} onChange={e => set('appearanceNotes', e.target.value)} placeholder="Physical description to help you recognize them..." rows={2} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Memorable Quotes</label>
              <Textarea value={form.notableQuotes ?? ''} onChange={e => set('notableQuotes', e.target.value)} placeholder="Things they said that stuck with you..." rows={2} />
            </div>

            {/* Tags */}
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Tags / Interests</label>
              <div className="flex gap-2 mb-2 flex-wrap">
                {(form.tags ?? []).map(t => (
                  <span key={t} className="inline-flex items-center gap-1 bg-primary/20 text-primary text-xs rounded-full px-2 py-0.5">
                    {t}
                    <button type="button" onClick={() => removeTag(t)}><X size={10} /></button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={tagInput}
                  onChange={e => setTagInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addTag() } }}
                  placeholder="hiking, music, travel…"
                  className="flex-1"
                />
                <Button type="button" variant="secondary" size="sm" onClick={addTag}>
                  <Plus size={12} /> Add
                </Button>
              </div>
            </div>

            {/* Interest level */}
            <div>
              <label className="text-xs text-muted-foreground mb-2 block">Interest Level</label>
              <div className="flex gap-2">
                {([0,1,2,3,4,5] as const).map(level => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => set('interestLevel', level)}
                    className={`flex-1 py-2 rounded-md text-xs font-medium transition-colors border ${
                      form.interestLevel === level
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'border-border text-muted-foreground hover:bg-secondary'
                    }`}
                  >
                    {level === 0 ? '—' : '⭐'.repeat(level)}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Social / Contact */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Social Handles</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">KakaoTalk ID</label>
                <Input value={form.kakaoId ?? ''} onChange={e => set('kakaoId', e.target.value)} placeholder="kakao_id" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">LINE ID</label>
                <Input value={form.lineId ?? ''} onChange={e => set('lineId', e.target.value)} placeholder="line_id" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Instagram</label>
                <Input value={form.instagramHandle ?? ''} onChange={e => set('instagramHandle', e.target.value)} placeholder="@username" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Follow-up */}
        <Card>
          <CardHeader><CardTitle className="text-sm">Follow-up</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Follow-up note</label>
              <Input value={form.followUpNote ?? ''} onChange={e => set('followUpNote', e.target.value)} placeholder="e.g. 등산 코스 공유하기로 했음" />
            </div>
            {form.followUpNote && (
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.followUpDone ?? false}
                  onChange={e => set('followUpDone', e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm">Done</span>
              </label>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-3 justify-end">
          <Button type="button" variant="outline" onClick={() => navigate(-1)}>Cancel</Button>
          <Button type="submit">{isEdit ? 'Save Changes' : 'Create Contact'}</Button>
        </div>
      </form>
    </div>
  )
}
