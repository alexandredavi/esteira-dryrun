import { AppShell } from "@/components/app-shell";
import { Toaster } from "@/components/ui/sonner";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppShell>{children}</AppShell>
      {/* O aviso "saiu da lista · Desfazer" da #13. Embaixo e no centro: perto do polegar no celular. */}
      {/* O Desfazer usa o `secondary` do DS: o padrão do Sonner é um botão escuro que competia com o Anotar. */}
      <Toaster
        position="bottom-center"
        toastOptions={{
          classNames: {
            toast: "cn-toast",
            actionButton: "bg-secondary! text-secondary-foreground! font-medium! h-9! px-3! rounded-md!",
          },
        }}
      />
    </>
  );
}
