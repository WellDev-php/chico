import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Brinco } from "@/shared/components/Brinco";

const NAV_LINKS = [
  { href: "#recursos", label: "Recursos" },
  { href: "#arquitetura", label: "Arquitetura" }
];

export function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-stone-50/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex items-center gap-2 font-condensed text-2xl font-bold text-pasto-900"
        >
          <Brinco codigo="CH" tamanho="p" className="-my-2 scale-75" />
          CHICO
        </a>

        <nav className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-semibold text-stone-600 transition hover:text-emerald-900"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:block">
          <Link
            to="/login"
            className="rounded-xl bg-emerald-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800"
          >
            Acessar plataforma
          </Link>
        </div>

        <button
          type="button"
          aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
          onClick={() => setMenuOpen((v) => !v)}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-stone-700 md:hidden"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-stone-200 bg-stone-50 px-4 pb-4 md:hidden">
          <nav className="flex flex-col gap-1 pt-2">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-2 py-2.5 text-base font-semibold text-stone-700 active:bg-stone-100"
              >
                {link.label}
              </a>
            ))}
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="mt-2 rounded-xl bg-emerald-900 px-5 py-3 text-center text-base font-bold text-white"
            >
              Acessar plataforma
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
