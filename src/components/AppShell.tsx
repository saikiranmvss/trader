import { Outlet, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useAppStore } from '@/store/appStore'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { CommandPalette } from './CommandPalette'
import { MobileNav } from './MobileNav'

export function AppShell() {
  const { theme, onboarded, bumpQuotes } = useAppStore()
  const location = useLocation()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const id = setInterval(() => bumpQuotes(), 2500)
    return () => clearInterval(id)
  }, [bumpQuotes])

  if (!onboarded && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main className="flex-1 overflow-auto p-3 md:p-4 pb-24 md:pb-4">
          <Outlet />
        </main>
      </div>
      <MobileNav />
      <CommandPalette />
    </div>
  )
}
