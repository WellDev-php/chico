import { EmptyState } from "@/shared/components/EmptyState";
import { useOpenCreate } from "@/shared/layouts/AppLayout";

export function ManejoPage() {
  const { openCreate } = useOpenCreate();

  return (
    <EmptyState
      message="Nenhum manejo registrado ainda."
      actionLabel="Registrar manejo"
      onCreate={openCreate}
    />
  );
}
