import { useState } from 'react'
import { Plus, Trash2, Edit, Download, Upload, Palette, Save } from 'lucide-react'
import { useAppStore } from '@/store'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { GROUP_COLORS, uid } from '@/lib/utils'
import type { MeetupGroup, IcebreakerTemplate } from '@/db/types'
import * as db from '@/db/database'

export function SettingsPage() {
  const { groups, saveGroup, deleteGroup, showToast } = useAppStore()
  const [showGroupForm, setShowGroupForm] = useState(false)
  const [editingGroup, setEditingGroup] = useState<MeetupGroup | undefined>()

  async function handleExport() {
    const json = await db.exportAllData()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `meetup-contacts-backup-${new Date().toISOString().slice(0,10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Backup downloaded')
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    try {
      await db.importAllData(text)
      window.location.reload()
    } catch {
      showToast('Import failed — invalid file', 'error')
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your groups and data</p>
      </div>

      {/* Groups */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-sm">
            <span>My Meetup Groups</span>
            <Button size="sm" onClick={() => { setEditingGroup(undefined); setShowGroupForm(true) }}>
              <Plus size={12} /> Add Group
            </Button>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {groups.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              No groups yet. Add your 4 monthly BAND groups here.
            </p>
          )}
          {groups.map(g => (
            <div key={g.id} className="flex items-center gap-3 p-2 rounded-md bg-secondary/50">
              <div className="w-4 h-4 rounded-full shrink-0" style={{ background: g.colorTag }} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium">{g.name}</div>
                {g.description && <div className="text-xs text-muted-foreground truncate">{g.description}</div>}
              </div>
              <Button variant="ghost" size="icon" onClick={() => { setEditingGroup(g); setShowGroupForm(true) }}>
                <Edit size={12} />
              </Button>
              <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => deleteGroup(g.id)}>
                <Trash2 size={12} />
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Icebreakers */}
      <IcebreakerSettings />

      {/* Data */}
      <Card>
        <CardHeader><CardTitle className="text-sm">Data Backup</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">
            All data is stored locally in your browser. Export regularly to keep a backup.
          </p>
          <div className="flex gap-3">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download size={13} /> Export JSON
            </Button>
            <label className="inline-flex items-center gap-2 h-9 px-4 text-sm font-medium rounded-md border border-border bg-transparent hover:bg-secondary transition-colors cursor-pointer">
              <Upload size={13} /> Import JSON
              <input type="file" accept=".json" className="hidden" onChange={handleImport} />
            </label>
          </div>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader><CardTitle className="text-sm">About</CardTitle></CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground">
            Meetup Contact Manager v0.1 · All data stored locally, never leaves your device.
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Install on iPhone: open in Safari → Share → "Add to Home Screen"
          </p>
        </CardContent>
      </Card>

      <GroupFormDialog
        open={showGroupForm}
        onClose={() => setShowGroupForm(false)}
        group={editingGroup}
      />
    </div>
  )
}

function GroupFormDialog({ open, onClose, group }: { open: boolean; onClose: () => void; group?: MeetupGroup }) {
  const { saveGroup } = useAppStore()
  const [name, setName] = useState(group?.name ?? '')
  const [description, setDescription] = useState(group?.description ?? '')
  const [color, setColor] = useState(group?.colorTag ?? GROUP_COLORS[0])

  // Sync when group changes
  useState(() => {
    setName(group?.name ?? '')
    setDescription(group?.description ?? '')
    setColor(group?.colorTag ?? GROUP_COLORS[0])
  })

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    await saveGroup({ id: group?.id, name, description, colorTag: color })
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} title={group ? 'Edit Group' : 'New Meetup Group'}>
      <form onSubmit={handleSubmit} className="p-4 space-y-3">
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Group Name *</label>
          <Input
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. 40대 게이 등산 모임"
            required
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-1 block">Description</label>
          <Input
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Optional notes about this group"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground mb-2 block">Color Tag</label>
          <div className="flex gap-2 flex-wrap">
            {GROUP_COLORS.map(c => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="w-8 h-8 rounded-full transition-all"
                style={{ background: c, outline: color === c ? `3px solid ${c}` : 'none', outlineOffset: '2px' }}
              />
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" style={{ background: color }}>
            <Save size={13} /> {group ? 'Save' : 'Create'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

function IcebreakerSettings() {
  const [icebreakers, setIcebreakers] = useState<IcebreakerTemplate[]>([])
  const [loaded, setLoaded] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [newText, setNewText] = useState('')
  const [newTag, setNewTag] = useState('')

  async function load() {
    const all = await db.getIcebreakers()
    setIcebreakers(all)
    setLoaded(true)
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault()
    if (!newText.trim()) return
    const t = await db.saveIcebreaker({ text: newText.trim(), triggerTag: newTag.trim() || undefined, isBuiltIn: false })
    setIcebreakers(prev => [...prev, t])
    setNewText(''); setNewTag(''); setShowForm(false)
  }

  async function handleDelete(id: string) {
    await db.deleteIcebreaker(id)
    setIcebreakers(prev => prev.filter(t => t.id !== id))
  }

  if (!loaded) {
    return (
      <Card>
        <CardHeader><CardTitle className="text-sm">Icebreaker Templates</CardTitle></CardHeader>
        <CardContent>
          <Button variant="outline" size="sm" onClick={load}>View & Edit</Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-sm">
          <span>Icebreaker Templates</span>
          <Button size="sm" onClick={() => setShowForm(true)}><Plus size={12} /> Add</Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="max-h-60 overflow-y-auto space-y-1">
          {icebreakers.map(t => (
            <div key={t.id} className="flex items-start gap-2 p-2 rounded bg-secondary/50 text-sm">
              <div className="flex-1">
                <span>{t.text}</span>
                {t.triggerTag && <Badge variant="outline" className="ml-1 text-[10px]">#{t.triggerTag}</Badge>}
                {t.isBuiltIn && <Badge variant="secondary" className="ml-1 text-[10px]">built-in</Badge>}
              </div>
              {!t.isBuiltIn && (
                <Button variant="ghost" size="icon" className="text-destructive shrink-0" onClick={() => handleDelete(t.id)}>
                  <Trash2 size={11} />
                </Button>
              )}
            </div>
          ))}
        </div>
        {showForm && (
          <form onSubmit={handleAdd} className="space-y-2 pt-2 border-t border-border">
            <Input value={newText} onChange={e => setNewText(e.target.value)} placeholder="Conversation starter…" required />
            <div className="flex gap-2">
              <Input value={newTag} onChange={e => setNewTag(e.target.value)} placeholder="Tag trigger (optional, e.g. hiking)" className="flex-1" />
              <Button type="submit" size="sm">Add</Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
