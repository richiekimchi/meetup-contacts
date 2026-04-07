import { NavLink, useLocation } from 'react-router-dom'
import { LayoutDashboard, Users, CalendarDays, Upload, Settings, ChevronRight } from 'lucide-react'
import { useAppStore } from '@/store'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/',         icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/contacts', icon: Users,           label: 'Contacts' },
  { to: '/events',   icon: CalendarDays,    label: 'Events' },
  { to: '/import',   icon: Upload,          label: 'Import' },
  { to: '/settings', icon: Settings,        label: 'Settings' },
]

export function Sidebar({ onClose }: { onClose?: () => void }) {
  const { groups, activeGroupFilter, setActiveGroupFilter } = useAppStore()
  const location = useLocation()

  return (
    <aside className="flex flex-col h-full bg-card border-r border-border w-60 shrink-0">
      {/* Logo */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-white font-bold text-sm">MC</span>
          </div>
          <div>
            <div className="font-semibold text-sm">Meetup Contacts</div>
            <div className="text-xs text-muted-foreground">Your social memory</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={onClose}
            className={({ isActive }) => cn(
              'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
              isActive
                ? 'bg-primary/20 text-primary font-medium'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            )}
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}

        {/* Group filters */}
        {groups.length > 0 && (
          <div className="pt-4">
            <div className="px-3 mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              My Groups
            </div>
            <button
              onClick={() => { setActiveGroupFilter(null); onClose?.() }}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                activeGroupFilter === null && location.pathname === '/contacts'
                  ? 'bg-primary/20 text-primary font-medium'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
              )}
            >
              <div className="w-3 h-3 rounded-full bg-muted-foreground" />
              All Groups
            </button>
            {groups.map(g => (
              <button
                key={g.id}
                onClick={() => { setActiveGroupFilter(g.id); onClose?.() }}
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                  activeGroupFilter === g.id
                    ? 'bg-secondary text-foreground font-medium'
                    : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
                )}
              >
                <div className="w-3 h-3 rounded-full shrink-0" style={{ background: g.colorTag }} />
                <span className="truncate">{g.name}</span>
              </button>
            ))}
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-border">
        <div className="text-xs text-muted-foreground text-center">
          Data stored locally · Private
        </div>
      </div>
    </aside>
  )
}
