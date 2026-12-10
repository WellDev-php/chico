import { NavLink } from "react-router-dom";

// Lotes (animais em grupo) e matrizes (fêmeas acompanhadas uma a uma) formam o plantel.
export function PlantelAbas() {
  const cls = ({ isActive }: { isActive: boolean }) =>
    `flex-1 rounded-md py-2 text-center font-semibold ${
      isActive ? "bg-white text-pasto-900 shadow-sm" : "text-stone-500"
    }`;
  return (
    <nav aria-label="Plantel" className="mx-4 mt-4 flex gap-1 rounded-lg bg-stone-200 p-1">
      <NavLink to="/app/lotes" end className={cls}>
        Lotes
      </NavLink>
      <NavLink to="/app/matrizes" className={cls}>
        Matrizes
      </NavLink>
    </nav>
  );
}
