"use client";
import Sidebar from '@/components/Sidebar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex bg-slate-900 min-h-screen">
      <Sidebar />
      <div className="flex-1 w-full max-w-[100vw] sm:max-w-[calc(100vw-80px)] md:max-w-[calc(100vw-250px)] ml-0 text-white min-h-screen">
        <main className="p-8 mx-auto xl:max-w-7xl">
            {children}
        </main>
      </div>
    </div>
  );
}
