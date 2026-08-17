'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function MobileNav({ isOpen, onClose }: MobileNavProps) {
  const pathname = usePathname();

  if (!isOpen) return null;

  const navItems = [
    { name: 'Dashboard', href: '/', icon: 'dashboard' },
    { name: 'Devices', href: '/devices', icon: 'router' },
    { name: 'Diagnostics', href: '/devices/iphone-13', icon: 'troubleshoot' },
    { name: 'Network Health', href: '#', icon: 'monitor_heart' },
    { name: 'RF Analysis', href: '#', icon: 'analytics' },
    { name: 'Settings', href: '#', icon: 'settings' },
  ];

  return (
    <div className="fixed inset-0 z-50 md:hidden flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-on-background/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-[280px] max-w-[80vw] bg-surface-container-low h-full shadow-xl flex flex-col p-md z-10">
        <div className="flex justify-between items-center mb-lg">
          <div className="flex items-center gap-xs">
            <span className="material-symbols-outlined text-primary text-2xl">wifi_tethering</span>
            <span className="font-headline-sm text-headline-sm font-bold text-primary">
              Band Analyzer
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-on-surface-variant hover:bg-surface-container-high"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <ul className="flex flex-col gap-xs flex-grow">
          {navItems.map((item) => {
            const isActive =
              item.href === '/'
                ? pathname === '/'
                : item.href !== '#' && pathname.startsWith(item.href);

            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  onClick={onClose}
                  className={`flex items-center gap-md px-md py-sm rounded-lg font-label-md text-label-md transition-colors ${
                    isActive
                      ? 'bg-secondary-fixed text-on-secondary-fixed font-bold'
                      : 'text-on-surface-variant hover:bg-surface-container-high'
                  }`}
                >
                  <span className="material-symbols-outlined">{item.icon}</span>
                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Profile Footer */}
        <div className="mt-auto pt-md border-t border-outline-variant flex items-center gap-sm">
          <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center text-on-primary">
            <span className="material-symbols-outlined">person</span>
          </div>
          <div>
            <p className="font-label-md text-label-md text-on-surface">Admin Console</p>
            <p className="font-body-md text-xs text-on-surface-variant">Network Ops Center</p>
          </div>
        </div>
      </div>
    </div>
  );
}
