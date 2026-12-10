import { useState } from "react";
import { NavLink, Outlet, useLocation, useOutletContext } from "react-router-dom";
import { Home, LayoutGrid, Boxes, ClipboardList, Plus, LogOut } from "lucide-react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { Brinco } from "@/shared/components/Brinco";
import { CreateLoteModal } from "@/features/lotes/components/CreateLoteModal";
import { CreateBaiaModal } from "@/features/baias/components/CreateBaiaModal";
import { CreateMatrizModal } from "@/features/reproducao/components/CreateMatrizModal";
import { CreateManejoModal } from "@/features/manejo/components/CreateManejoModal";

const TABS = [
  { to: "/app", icon: Home, label: "Início" },
  { to: "/app/baias", icon: LayoutGrid, label: "Baias" },
  { to: "/app/lotes", icon: Boxes, label: "Lotes" },
  { to: "/app/manejo", icon: ClipboardList, label: "Manejo" }
];

const TITLES: Record<string, string> = {
  "/app": "CHICO",
  "/app/baias": "Planta das baias",
  "/app/lotes": "Lotes",
  "/app/matrizes": "Matrizes",
  "/app/manejo": "Manejo"
};

function tituloDaTela(pathname: string) {
  if (TITLES[pathname]) return TITLES[pathname];
  if (pathname.startsWith("/app/lotes/")) return "Lote";
  if (pathname.startsWith("/app/baias/")) return "Baia";
  if (pathname.startsWith("/app/matrizes/")) return "Matriz";
  return "CHICO";
}

interface AppOutletContext {
  openCreate: () => void;
}

export function useOpenCreate() {
  return useOutletContext<AppOutletContext>();
}

export function AppLayout() {
  const { logout } = useAuth();
  const { pathname } = useLocation();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const openCreate = () => setIsCreateOpen(true);
  const closeCreate = () => setIsCreateOpen(false);

  return (
    <div className="mx-auto min-h-screen w-full max-w-105 bg-stone-50 shadow-xl">
      <header className="sticky top-0 z-20 flex items-center gap-2.5 bg-pasto-900 px-4 py-2.5 text-white">
        {pathname === "/app" && <Brinco codigo="CH" tamanho="p" className="-my-1" />}
        <h1 className="flex-1 font-condensed text-2xl font-bold tracking-wide">
          {tituloDaTela(pathname)}
        </h1>
        <button
          onClick={logout}
          aria-label="Sair"
          className="flex h-11 w-11 items-center justify-center rounded-full active:bg-pasto-800"
        >
          <LogOut size={20} className="text-pasto-200" />
        </button>
      </header>

      <main>
        <Outlet context={{ openCreate } satisfies AppOutletContext} />
      </main>

      <nav className="fixed bottom-0 z-40 w-full max-w-105 border-t border-stone-200 bg-white px-2 pb-4 pt-0">
        <div className="flex items-center justify-between">
          <div className="flex flex-1 items-center justify-around">
            {TABS.slice(0, 2).map((t) => (
              <Tab key={t.to} {...t} />
            ))}
          </div>
          {/* Espaço reservado para o FAB, que fica sobreposto e centralizado via position absolute. */}
          <div className="w-16 shrink-0" />
          <div className="flex flex-1 items-center justify-around">
            {TABS.slice(2).map((t) => (
              <Tab key={t.to} {...t} />
            ))}
          </div>
        </div>

        <button
          type="button"
          aria-label="Registrar"
          onClick={openCreate}
          className="pointer-events-auto absolute -top-6 left-1/2 z-50 flex h-16 w-16 -translate-x-1/2 items-center justify-center rounded-full border-4 border-white bg-brinco text-stone-900 shadow-md transition active:scale-95"
        >
          <Plus size={30} strokeWidth={2.5} />
        </button>
      </nav>

      {pathname === "/app/lotes" && <CreateLoteModal open={isCreateOpen} onClose={closeCreate} />}
      {pathname === "/app/baias" && <CreateBaiaModal open={isCreateOpen} onClose={closeCreate} />}
      {pathname === "/app/matrizes" && (
        <CreateMatrizModal open={isCreateOpen} onClose={closeCreate} />
      )}
      {/* Nas demais telas, o botão central registra um manejo (ação mais comum do dia). */}
      {!["/app/lotes", "/app/baias", "/app/matrizes"].includes(pathname) && (
        <CreateManejoModal open={isCreateOpen} onClose={closeCreate} />
      )}
    </div>
  );
}

function Tab({ to, icon: Icon, label }: (typeof TABS)[number]) {
  const { pathname } = useLocation();
  // Matrizes ficam dentro de "Lotes" (o plantel), então a aba continua acesa.
  const plantel = to === "/app/lotes" && pathname.startsWith("/app/matrizes");
  return (
    <NavLink
      to={to}
      end={to === "/app"}
      className={({ isActive: ativa }) => {
        const isActive = ativa || plantel;
        return `flex min-w-16 flex-col items-center gap-0.5 border-t-[3px] px-3 pb-1 pt-1.5 ${
          isActive ? "border-pasto-700 text-pasto-800" : "border-transparent text-stone-400"
        }`;
      }}
    >
      <Icon size={22} />
      <span className="text-xs font-semibold">{label}</span>
    </NavLink>
  );
}
