import { ReactNode, useEffect } from "react";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { useApp } from "@/lib/store";
import { useLocation } from "wouter";

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { currentUser } = useApp();
  const [location, setLocation] = useLocation();

  useEffect(() => {
    // Protect routes
    if (!currentUser) {
      setLocation("/auth/login");
    }
  }, [currentUser, setLocation]);

  if (!currentUser) return null;

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <div className="flex-1 flex flex-col ml-64 min-w-0 transition-all duration-300 ease-in-out">
        <Topbar />
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto w-full animate-in fade-in duration-500">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
