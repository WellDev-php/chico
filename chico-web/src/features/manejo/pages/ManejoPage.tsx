import { EmptyState } from "@/shared/components/EmptyState";
import { useOpenCreate } from "@/shared/layouts/AppLayout";

export function ManejoPage() {
  const { openCreate } = useOpenCreate();

  return (
    <EmptyState
      titulo="Nenhum manejo hoje"
      descricao="Registre pesagens, vacinas, ração e partos conforme forem acontecendo no galpão."
      actionLabel="Registrar manejo"
      onCreate={openCreate}
    />
  );
}
