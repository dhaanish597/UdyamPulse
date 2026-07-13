'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, Menu, X } from 'lucide-react';

export default function NavBar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const links = [
    { href: '/dashboard', label: 'Officer Dashboard' },
    { href: '/methodology', label: 'Methodology' },
  ];

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur-sm border-b border-neutral-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 gap-2">
        <Link href="/" className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[hsl(var(--primary))] flex items-center justify-center group-hover:bg-[hsl(168,56%,34%)] transition-colors shrink-0">
            <Activity className="w-4.5 h-4.5 text-white" strokeWidth={2.5} />
          </div>
          <span className="font-bold text-lg sm:text-xl text-[hsl(var(--navy-800))] tracking-tight whitespace-nowrap">
            Udyam<span className="text-[hsl(168,56%,34%)]">Pulse</span>
          </span>
        </Link>

        <div className="flex items-center gap-1">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`hidden md:inline-block px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                pathname.startsWith(l.href)
                  ? 'bg-[hsl(var(--navy-50))] text-[hsl(var(--navy-700))]'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              {l.label}
            </Link>
          ))}
          <Link
            href="/score/new"
            className="md:ml-2 px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[hsl(var(--primary))] text-white hover:bg-[hsl(220,50%,22%)] transition-colors whitespace-nowrap"
          >
            <span className="sm:hidden">Score</span>
            <span className="hidden sm:inline">Score a Business</span>
          </Link>
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((v) => !v)}
            className="md:hidden ml-1 w-9 h-9 shrink-0 flex items-center justify-center rounded-lg text-neutral-600 hover:bg-neutral-100 transition-colors"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-neutral-200 bg-white px-4 py-2">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setMenuOpen(false)}
              className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                pathname.startsWith(l.href)
                  ? 'bg-[hsl(var(--navy-50))] text-[hsl(var(--navy-700))]'
                  : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
