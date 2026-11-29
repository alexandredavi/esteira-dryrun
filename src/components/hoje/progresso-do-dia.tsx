import { cn } from "@/lib/utils";

/**
 * Progresso do dia (#15): "X de Y feitas". O número de feitas vai na primária, que o DS reserva para a ação
 * principal e o progresso; os números são tabulares para não pularem quando mudam. Sem barra, sem comemoração:
 * "3 de 3 feitas" é dito do mesmo jeito que "1 de 3 feitas".
 */
export function ProgressoDoDia({ feitas, total }: { feitas: number; total: number }) {
  return (
    <p aria-live="polite" aria-atomic="true" className="text-sm text-muted-foreground">
      {/* Com nenhuma feita, o zero fica neutro: a primária marca o que andou, não o que falta. */}
      <span className={cn("font-semibold tabular-nums", feitas > 0 ? "text-primary" : "text-foreground")}>
        {feitas}
      </span>{" "}
      de{" "}
      <span className="font-semibold text-foreground tabular-nums">{total}</span> {total === 1 ? "feita" : "feitas"}
    </p>
  );
}
