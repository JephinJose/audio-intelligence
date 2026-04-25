import { Mic } from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";

export function Layout() {
  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="w-56 flex-shrink-0 border-r border-gray-800 bg-gray-950 flex flex-col">
        <div className="flex items-center gap-2.5 px-5 py-5 border-b border-gray-800">
          <Mic size={20} className="text-violet-400" />
          <span className="font-semibold text-gray-100 text-sm tracking-wide">Audio Intel</span>
        </div>
        <nav className="flex-1 px-3 py-4">
          <NavLink
            to="/"
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                isActive
                  ? "bg-violet-600/20 text-violet-400"
                  : "text-gray-400 hover:text-gray-200 hover:bg-gray-800"
              }`
            }
          >
            <Mic size={16} /> Sessions
          </NavLink>
        </nav>
        <div className="px-5 py-4 border-t border-gray-800">
          <p className="text-xs text-gray-600">Whisper + Ollama</p>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto bg-gray-950">
        <Outlet />
      </main>
    </div>
  );
}
