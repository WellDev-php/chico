import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { ApiError } from "@/shared/lib/apiClient";

// Entra na granja de demonstração. O servidor gratuito dorme quando ninguém
// usa, então a primeira entrada pode levar perto de um minuto: o botão avisa.
export function BotaoVisitante({
  className,
  texto = "Entrar como visitante"
}: {
  className: string;
  texto?: string;
}) {
  const { entrarComoVisitante } = useAuth();
  const navigate = useNavigate();
  const [estado, setEstado] = useState<"parado" | "entrando" | "erro">("parado");
  const [erro, setErro] = useState("");

  async function entrar() {
    setEstado("entrando");
    try {
      await entrarComoVisitante();
      navigate("/app", { replace: true });
    } catch (err) {
      setEstado("erro");
      setErro(
        err instanceof ApiError
          ? err.message
          : "O servidor da demonstração não respondeu. Tente de novo em instantes."
      );
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={entrar}
        disabled={estado === "entrando"}
        className={`${className} disabled:opacity-70`}
      >
        {estado === "entrando" ? "Preparando a granja…" : texto}
      </button>
      <p aria-live="polite" className="mt-2 text-sm opacity-80">
        {estado === "entrando" &&
          "Na primeira entrada o servidor pode levar até 1 minuto para acordar."}
        {estado === "erro" && erro}
      </p>
    </div>
  );
}
