'use client';
import { useState } from 'react';
import {
  LayoutDashboard, Activity, Shield, History,
  Bell, Terminal, Settings, User
} from 'lucide-react';
import clsx from 'clsx';
import Image from 'next/image';

const SIDEBAR_ITEMS = [
  { icon: LayoutDashboard, id: 'dashboard' },
  { icon: Activity, id: 'traffic' },
  { icon: Shield, id: 'threats' },
  { icon: History, id: 'history' },
];

const HEADER_NAV = [
  { label: 'DASHBOARD', id: 'dashboard' },
  { label: 'TRAFFIC', id: 'traffic' },
  { label: 'THREATS', id: 'threats' },
];

export default function DashboardLayout({ children }) {
  const [activeNav, setActiveNav] = useState('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-[#0b0f13] text-slate-100 overflow-hidden font-mono">

      {/* ── Sidebar (Hidden on mobile unless toggled) ── */}
      <aside className={clsx(
        "fixed inset-y-0 left-0 w-[72px] flex flex-col items-center py-6 gap-6 border-r border-[#1a2535] bg-[#0d131a] z-50 transition-transform duration-300 lg:static lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="relative mb-4">
          <div className="w-9 h-9 flex items-center justify-center">
            <Image src="/logo.png" height={32} width={32} alt="logo" />
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-6 w-full items-center">
          {SIDEBAR_ITEMS.map(({ icon: Icon, id }) => (
            <button
              key={id}
              onClick={() => {
                setActiveNav(id);
                setIsSidebarOpen(false);
              }}
              className={clsx(
                'w-10 h-10 flex items-center justify-center transition-all duration-200 relative',
                activeNav === id
                  ? 'text-[#00ff9d]'
                  : 'text-slate-500 hover:text-slate-300'
              )}
            >
              <Icon className="w-4 h-4" />
              {activeNav === id && (
                <span className="absolute left-0 w-0.5 h-6 bg-[#00ff9d] rounded-r" />
              )}
            </button>
          ))}
        </div>
      </aside>

      {/* Overlay for mobile sidebar */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* ── Main Content ── */}
      <div className="flex-1 flex flex-col overflow-hidden w-full">

        {/* ── Top Header ── */}
        <header className="h-16 flex items-center justify-between px-4 sm:px-8 border-b border-[#1a2535] bg-[#0b0f13] z-10 flex-shrink-0">
          
          <div className="flex items-center gap-4 sm:gap-10">
            {/* Mobile Menu Toggle */}
            <button 
              className="lg:hidden p-2 text-slate-400 hover:text-white"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            >
              <Terminal className="w-5 h-5" />
            </button>

            <div className="text-[#00ff9d] text-base sm:text-lg font-bold tracking-widest font-serif">
              SENTINEL<span className="text-white">_OS</span>
            </div>
            
            <nav className="hidden sm:flex items-center gap-6">
              {HEADER_NAV.map((nav) => (
                <button
                  key={nav.id}
                  onClick={() => setActiveNav(nav.id)}
                  className={clsx(
                    'text-[10px] tracking-widest pb-1 transition-all border-b-2',
                    activeNav === nav.id
                      ? 'text-[#00ff9d] border-[#00ff9d]'
                      : 'text-slate-400 border-transparent hover:text-slate-200'
                  )}
                >
                  {nav.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <button className="text-slate-500 hover:text-white transition-colors">
              <Bell className="w-4 h-4" />
            </button>
            <div className="w-8 h-8 rounded-full bg-[#1a2535] border border-[#2a3a4a] flex items-center justify-center text-[10px] text-slate-400">
              <User className="w-4 h-4" />
            </div>
          </div>

        </header>

        {/* ── Page Content ── */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-8 scrollbar-thin scrollbar-thumb-[#1a2535]">
          {children}
        </main>
      </div>
    </div>
  );
}
