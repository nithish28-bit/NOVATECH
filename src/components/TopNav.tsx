'use client';

import { useState } from 'react';
import MobileNav from './MobileNav';

interface TopNavProps {
  title?: string;
  onSearch?: (term: string) => void;
}

export default function TopNav({ title = 'Dashboard Overview', onSearch }: TopNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    if (onSearch) {
      onSearch(e.target.value);
    }
  };

  return (
    <>
      {/* Mobile Top Header */}
      <header className="md:hidden flex justify-between items-center px-gutter py-xs w-full bg-surface-container-lowest shadow-sm border-b border-outline-variant sticky top-0 z-50">
        <div className="flex items-center gap-sm">
          <span className="material-symbols-outlined text-primary text-2xl">wifi_tethering</span>
          <span className="font-headline-sm text-headline-sm font-bold text-primary">
            Wi-Fi Band Analyzer
          </span>
        </div>
        <div className="flex items-center gap-sm">
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-full transition-colors active:scale-95 duration-150"
            aria-label="Open navigation menu"
          >
            <span className="material-symbols-outlined">menu</span>
          </button>
        </div>
      </header>

      {/* Desktop Content Header */}
      <header className="hidden md:flex justify-between items-center px-gutter py-md w-full bg-surface-container-lowest shadow-[0px_4px_12px_rgba(30,64,175,0.05)] border-b border-outline-variant sticky top-0 z-30">
        <div>
          <h2 className="font-headline-md text-headline-md text-on-surface font-semibold">{title}</h2>
        </div>
        <div className="flex items-center gap-md">
          <div className="flex bg-surface-container-low rounded-full px-sm py-xs border border-outline-variant items-center">
            <span className="material-symbols-outlined text-on-surface-variant text-sm mr-xs">search</span>
            <input
              type="text"
              value={searchTerm}
              onChange={handleSearch}
              placeholder="Search devices or bands..."
              className="bg-transparent border-none focus:outline-none focus:ring-0 text-body-md w-48 text-on-surface placeholder:text-on-surface-variant p-0 h-auto"
            />
          </div>
          <div className="flex items-center gap-xs text-on-surface-variant">
            <button className="p-xs hover:bg-surface-container-high rounded-full transition-colors active:scale-95 duration-150 relative">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-1 right-1 w-2 h-2 bg-error rounded-full"></span>
            </button>
            <button className="p-xs hover:bg-surface-container-high rounded-full transition-colors active:scale-95 duration-150">
              <span className="material-symbols-outlined">settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Navigation */}
      <MobileNav isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
    </>
  );
}
