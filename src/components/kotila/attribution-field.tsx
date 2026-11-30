"use client";
// Required Set-or-overhead choice for every expense; value is a Set id or "overhead". With `multiple`, several Sets can share one bill
import { useId } from "react";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@/components/ui/radio-group";
import { checkedOverheadClasses, checkedSetClasses, pickedOverheadClasses, pickedSetClasses, tileClasses, TileText } from "@/components/kotila/attribution-tile";
import { Hint } from "@/components/kotila/hint";
import { OVERHEAD } from "@/constants/attribution";
import { useControlled } from "@/hooks/use-controlled";
import { Icon } from "@/svgs/icon";
import { cn } from "@/utils/cn";

type AttributionFieldProps = {
  sets: { id: string; label: string; meta?: string }[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  // Several Sets can share one bill; overhead stands alone
  multiple?: boolean;
  values?: string[];
  onValuesChange?: (values: string[]) => void;
  showError?: boolean;
  label?: string;
  overheadHint?: string;
  // Off for things that always belong to one Set (ingredients)
  allowOverhead?: boolean;
};

export function AttributionField(props: AttributionFieldProps) {
  const { sets, showError, label, overheadHint, allowOverhead = true, multiple } = props;
  const labelId = useId();
  const [single, setSingle] = useControlled<string | undefined>(props.value, props.defaultValue, (v) => v && props.onChange?.(v));
  const picked = multiple ? (props.values ?? []) : single ? [single] : [];
  const missing = showError && !picked.length;
  // Overhead stands alone; a Set joins or leaves the share
  const pick = (id: string) => {
    if (!multiple) return setSingle(id);
    props.onValuesChange?.(id === OVERHEAD ? [OVERHEAD] : picked.includes(id) ? picked.filter((p) => p !== id) : [...picked.filter((p) => p !== OVERHEAD), id]);
  };
  const tiles = [
    ...sets.map((s) => ({ id: s.id, label: s.label, meta: s.meta, overhead: false })),
    ...(allowOverhead ? [{ id: OVERHEAD, label: "Farm overhead", meta: overheadHint ?? "Shared by all Sets", overhead: true }] : []),
  ];
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3">
        <span id={labelId} className="text-[15px] leading-5 font-semibold text-ink">
          {label ?? "Which Set is this for?"}
          <span className="ml-0.5 text-alert" aria-hidden>{" *"}</span>
        </span>
        <Hint label="Why this is required" message={multiple ? "Every cost belongs to one Set, to Sets sharing it evenly, or to the whole farm. That is how profit per Set is worked out." : "Every cost belongs to one Set or to the whole farm. That is how profit per Set is worked out."} />
      </div>
      {multiple ? (
        <div role="group" aria-labelledby={labelId} className="flex flex-wrap gap-2">
          {tiles.map((t) => {
            const on = picked.includes(t.id);
            return (
              <button key={t.id} type="button" role="checkbox" aria-checked={on} onClick={() => pick(t.id)} className={cn(tileClasses, on && (t.overhead ? pickedOverheadClasses : pickedSetClasses), missing && "border-alert")}>
                <TileText label={t.label} meta={t.meta} />
              </button>
            );
          })}
        </div>
      ) : (
        <RadioGroup value={single ?? null} onValueChange={(next) => pick(String(next))} aria-labelledby={labelId} aria-required className="flex flex-wrap gap-2">
          {tiles.map((t) => (
            <Radio.Root key={t.id} value={t.id} render={<button type="button" />} nativeButton className={cn(tileClasses, t.overhead ? checkedOverheadClasses : checkedSetClasses, missing && "border-alert")}>
              <TileText label={t.label} meta={t.meta} />
            </Radio.Root>
          ))}
        </RadioGroup>
      )}
      {multiple && sets.length > 1 && picked.length < 2 ? <p className="m-0 text-caption font-medium text-ink-muted">Tap more than one Set to share the bill between them evenly.</p> : null}
      {missing ? (
        <div role="alert" className="flex items-center gap-1.5 text-sm leading-5 font-semibold text-alert">
          <Icon name="alert" size={16} />
          {allowOverhead ? "Choose a Set or farm overhead before saving." : "Choose the Set before saving."}
        </div>
      ) : null}
    </div>
  );
}
