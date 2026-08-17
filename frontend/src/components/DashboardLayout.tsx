'use client';

import Sidebar from './Sidebar';
import TopNav from './TopNav';

interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  onSearch?: (term: string) => void;
}

export default function DashboardLayout({ children, title, onSearch }: DashboardLayoutProps) {
  return (
    <div className="flex flex-col md:flex-row min-h-screen overflow-x-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col md:ml-[260px] min-h-screen">
        <TopNav title={title} onSearch={onSearch} />
        <div className="p-gutter lg:p-xl flex-grow flex flex-col gap-xl">
          {children}
        </div>
      </main>
    </div>
  );
}
