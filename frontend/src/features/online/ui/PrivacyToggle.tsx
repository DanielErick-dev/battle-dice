import { Globe, Lock } from "lucide-react";
import { Toggle } from "@/features/menu/ui/SetupControls";

/** Whether a room is listed for anyone or needs its code; the name says which one it is now. */
export function PrivacyToggle({ isPublic, onChange }: { isPublic: boolean; onChange: (isPublic: boolean) => void }) {
  const Icon = isPublic ? Globe : Lock;
  return (
    <Toggle
      on={isPublic}
      onChange={onChange}
      icon={<Icon className="size-3.5 text-amber-300" />}
      label={isPublic ? "Sala pública" : "Sala privada"}
      hint={isPublic ? "Aparece na lista para qualquer um entrar." : "Só entra quem tiver o código."}
    />
  );
}
