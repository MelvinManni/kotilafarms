// A step's one primary action, at the end of its fields: full width on phones
import { Button } from "@/components/kotila/button";

type StepSaveProps = { label: string; pending: boolean; disabled?: boolean; onSave: () => void };

export function StepSave({ label, pending, disabled, onSave }: StepSaveProps) {
  return (
    <div className="flex justify-end pt-1">
      <Button variant="primary" size="lg" icon="check" className="max-sm:w-full" onClick={onSave} disabled={pending || disabled}>
        {pending ? "Saving…" : label}
      </Button>
    </div>
  );
}
