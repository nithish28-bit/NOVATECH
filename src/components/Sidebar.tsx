'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Sidebar() {
  const pathname = usePathname();

  const navItems = [
    { name: 'Dashboard', href: '/', icon: 'dashboard' },
    { name: 'Devices', href: '/devices', icon: 'router' },
    { name: 'Diagnostics', href: '/devices/iphone-13', icon: 'troubleshoot' },
    { name: 'Network Health', href: '#', icon: 'monitor_heart' },
    { name: 'RF Analysis', href: '#', icon: 'analytics' },
    { name: 'Settings', href: '#', icon: 'settings' },
  ];

  return (
    <nav className="hidden md:flex flex-col w-[260px] h-screen bg-surface-container-low border-r border-outline-variant fixed left-0 top-0 z-40 px-md pt-md pb-lg flex-shrink-0">
      {/* Brand Logo Area */}
      <div className="mb-xl flex items-center gap-sm">
        <span className="material-symbols-outlined text-primary text-3xl">wifi_tethering</span>
        <div>
          <h1 className="text-headline-sm font-black text-primary leading-tight tracking-tight">
            Wi-Fi Band
            <br />
            Analyzer
          </h1>
        </div>
      </div>

      {/* Navigation Links */}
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
                className={`flex items-center gap-md px-md py-sm rounded-lg transition-all active:scale-[0.98] duration-150 group font-label-md text-label-md ${
                  isActive
                    ? 'bg-secondary-fixed text-on-secondary-fixed font-bold'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                }`}
              >
                <span
                  className={`material-symbols-outlined ${
                    isActive ? 'fill-icon text-on-secondary-fixed' : 'group-hover:text-primary transition-colors'
                  }`}
                >
                  {item.icon}
                </span>
                <span>{item.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Admin Profile Area */}
      <div className="mt-auto pt-md border-t border-outline-variant flex items-center gap-sm">
        <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center overflow-hidden flex-shrink-0 text-on-primary">
          <span className="material-symbols-outlined">person</span>
        </div>
        <div className="overflow-hidden">
          <p className="font-label-md text-label-md text-on-surface truncate">Admin Console</p>
          <p className="font-body-md text-[11px] text-on-surface-variant truncate">Network Ops Center</p>
        </div>
      </div>
    </nav>
  );
}
