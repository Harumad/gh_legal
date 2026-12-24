/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext } from 'react'

export const ADMIN_TABS = [
  'overview', 'analytics', 'orders', 'ai', 'campaigns', 'channels', 'companies', 'legal-sources', 'flags', 'announcements', 'team', 'audit', 'pricing', 'payments', 'health'
]

const AdminNavContext = createContext({ tab: 'overview', setTab: () => {} })

export function AdminNavProvider({ tab, setTab, children }) {
  return (
    <AdminNavContext.Provider value={{ tab, setTab }}>
      {children}
    </AdminNavContext.Provider>
  )
}

export function useAdminNav() {
  return useContext(AdminNavContext)
}