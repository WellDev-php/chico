import { useState, type FormEvent } from "react";
import { useCadastrarMatriz } from "../hooks/useReproducao";
import { ApiError } from "@/shared/lib/apiClient";
import { BotaoPrimario, Campo, MensagemErro, Sheet, campoCls } from "@/shared/components/Sheet";

export function CreateMatrizModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const cadastrar = useCadastrarMatriz();
  const [identificacao, setIdentificacao] = useState("");
  const [categoria, setCategoria] = useState<"leitoa" | "matriz">("leitoa");
  const [raca, setRaca] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  if (!open) return null;

  function fechar() {
    setIdentificacao("");
    setRaca("");
    setErro(null);
    onClose();
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    try {
      await cadastrar.mutateAsync({
        identificacao: identificacao.trim(),
        categoria,
        raca: raca.trim() || undefined
      });
      fechar();
    } catch (err) {
      setErro(
        err instanceof ApiError ? err.message : "Não foi possível cadastrar. Verifique a conexão."
      );
    }
  }

  return (
    <Sheet titulo="Nova matriz" onClose={fechar}>
      <form onSubmit={enviar} className="space-y-4">
        <Campo rotulo="Brinco">
          <input
            required
            value={identificacao}
            onChange={(e) => setIdentificacao(e.target.value)}
            placeholder="Ex.: M-102"
            autoCapitalize="characters"
            className={`${campoCls} uppercase placeholder:normal-case`}
          />
        </Campo>
        <fieldset>
          <legend className="mb-1.5 font-semibold text-stone-700">Categoria</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["leitoa", "Leitoa", "Ainda não pariu"],
                ["matriz", "Matriz", "Já teve parto"]
              ] as const
            ).map(([valor, rotulo, dica]) => (
              <label
                key={valor}
                className={`cursor-pointer rounded-lg border-2 p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brinco ${categoria === valor ? "border-pasto-700 bg-pasto-50" : "border-stone-200 bg-white"}`}
              >
                <input
                  type="radio"
                  name="categoria"
                  value={valor}
                  checked={categoria === valor}
                  onChange={() => setCategoria(valor)}
                  className="sr-only"
                />
                <span className="block font-semibold text-stone-900">{rotulo}</span>
                <span className="text-sm text-stone-500">{dica}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <Campo rotulo="Raça ou linhagem (opcional)">
          <input
            value={raca}
            onChange={(e) => setRaca(e.target.value)}
            placeholder="Ex.: Landrace x Large White"
            className={campoCls}
          />
        </Campo>
        <MensagemErro texto={erro} />
        <BotaoPrimario carregando={cadastrar.isPending} textoCarregando="Cadastrando…">
          Cadastrar matriz
        </BotaoPrimario>
      </form>
    </Sheet>
  );
}
