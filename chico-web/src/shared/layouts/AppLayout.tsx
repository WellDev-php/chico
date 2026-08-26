import { NavLink, Outlet, useLocation } from "react-router-dom";
import { Home, LayoutGrid, Boxes, Plus, LogOut } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";

const TABS = [
  { to: "/app", icon: Home, label: "Início" },
  { to: "/app/baias", icon: LayoutGrid, label: "Baias" },
  { to: "/app/lotes", icon: Boxes, label: "Lotes" }
];

const TITLES: Record<string, string> = {
  "/app": "CHICO",
  "/app/baias": "Baias",
  "/app/lotes": "Lotes"
};

export function AppLayout() {
  const { logout } = useAuth();
  const { pathname } = useLocation();

  return (
    <div className="mx-auto min-h-screen w-full max-w-105 bg-stone-50 shadow-xl">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-stone-200 bg-stone-50/95 px-4 py-3 backdrop-blur">
        <h1 className="flex-1 text-lg font-bold text-stone-900">{TITLES[pathname] ?? "CHICO"}</h1>
        <button
          onClick={logout}
          aria-label="Sair"
          className="flex h-11 w-11 items-center justify-center rounded-full active:bg-stone-200"
        >
          <LogOut size={20} className="text-stone-500" />
        </button>
      </header>

      <main>
        <Outlet />
      </main>

      <nav className="fixed bottom-0 z-40 w-full max-w-105 border-t border-stone-200 bg-white px-2 pb-4 pt-2">
        <div className="flex items-end justify-around">
          {TABS.slice(0, 2).map((t) => (
            <Tab key={t.to} {...t} />
          ))}
          {/* FAB de registro: ligue no fluxo de formulários (pesagem, vacina...) */}
          <button
            aria-label="Registrar"
            className="relative -top-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-900 text-white shadow-lg transition active:scale-95"
          >
            <Plus size={30} />
          </button>
          {TABS.slice(2).map((t) => (
            <Tab key={t.to} {...t} />
          ))}
        </div>
      </nav>
    </div>
  );
}

function Tab({ to, icon: Icon, label }: (typeof TABS)[number]) {
  return (
    <NavLink
      to={to}
      end={to === "/app"}
      className={({ isActive }) =>
        `flex min-w-16 flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 ${
          isActive ? "text-emerald-900" : "text-stone-400"
        }`
      }
    >
      <Icon size={22} />
      <span className="text-[11px] font-semibold">{label}</span>
    </NavLink>
  );
}
