import { cn } from '../../utils/cn.js'
import { ADMIN_TABS, useAdminNav } from '../layout/AdminNavContext.jsx'
import { ADMIN_NAV } from '../../utils/navigation.js'
import {
  SIDEBAR_ICON_ACTIVE_CLASS,
  SIDEBAR_ICON_CLASS,
  SIDEBAR_ICON_IDLE_CLASS,
  SIDEBAR_ITEM_ACTIVE_CLASS,
  SIDEBAR_ITEM_CLASS,
  SIDEBAR_ITEM_IDLE_CLASS,
  SIDEBAR_LABEL_CLASS,
  SIDEBAR_SECTION_CLASS,
} from './sidebarStyles.js'

export function AdminSidebar() {
  const { tab, setTab } = useAdminNav()
  // Mirror the workspace fallback so the highlight always matches the rendered tab.
  const activeTab = ADMIN_TABS.includes(tab) ? tab : 'overview'

  return (
    <aside className="hidden h-full shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex lg:w-60">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <nav aria-label="Platform" className="space-y-0.5 px-2 pt-4">
          <p className={cn('mb-2 px-2', SIDEBAR_SECTION_CLASS)}>
            Platform
          </p>
          {ADMIN_NAV.map((item) => {
            const active = activeTab === item.tab
            return (
              <button
                key={item.tab}
                onClick={() => setTab(item.tab)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  SIDEBAR_ITEM_CLASS,
                  active ? SIDEBAR_ITEM_ACTIVE_CLASS : SIDEBAR_ITEM_IDLE_CLASS
                )}
              >
                <item.icon
                  className={cn(
                    SIDEBAR_ICON_CLASS,
                    active ? SIDEBAR_ICON_ACTIVE_CLASS : SIDEBAR_ICON_IDLE_CLASS
                  )}
                />
                <span className={SIDEBAR_LABEL_CLASS}>{item.label}</span>
                {active && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
              </button>
            )
          })}
        </nav>
      </div>
    </aside>
  )
}