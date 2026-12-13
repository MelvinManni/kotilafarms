"use client";
// One vet visit's details: who it was for, the vet, why they came, what they found, cost; owners can remove it
import { Button } from "@/components/kotila/button";
import { Rows } from "@/components/kotila/rows";
import { Sheet } from "@/components/kotila/sheet";
import { useOnline } from "@/hooks/use-online";
import type { VetVisitRow } from "@/types/health";
import { farmDay } from "@/utils/format/dates";
import { naira } from "@/utils/format/naira";
import { enteredWhen, vetVisitPlace } from "@/utils/health/vet-visit-rows";

type VetVisitDetailSheetProps = { visit: VetVisitRow; canRemove: boolean; onRemove: () => void; onClose: () => void };

export function VetVisitDetailSheet({ visit, canRemove, onRemove, onClose }: VetVisitDetailSheetProps) {
  const online = useOnline();
  const notes = [
    { title: "Why they came", text: visit.reason },
    { title: "What they found or advised", text: visit.findings },
  ].filter((n) => n.text);
  return (
    <Sheet title={`Vet visit · ${visit.vetName}`} description={`${farmDay(visit.date)} ${visit.date.slice(0, 4)} · ${vetVisitPlace(visit)}`} onClose={onClose}
      footer={<>{canRemove ? <Button variant="danger" onClick={onRemove} disabled={!online}>Remove</Button> : null}<Button onClick={onClose}>Close</Button></>}>
      <Rows
        items={[
          { label: "Who it was for", value: vetVisitPlace(visit) },
          { label: "Vet", value: visit.vetName },
          { label: "Cost", value: visit.cost ? naira(visit.cost) : "None", sub: visit.cost ? "Saved as a Vet visits expense" : undefined },
          { label: "Entered by", value: visit.by.name, sub: enteredWhen(visit.createdAt) },
        ]}
      />
      {notes.map((n) => (
        <section key={n.title} className="flex flex-col gap-1">
          <h3 className="m-0 text-label font-medium text-foreground">{n.title}</h3>
          <p className="m-0 font-reading text-body-dense whitespace-pre-line text-foreground">{n.text}</p>
        </section>
      ))}
      {canRemove && !online ? <p className="m-0 font-reading text-caption text-fg-secondary">Removing a visit needs a connection.</p> : null}
    </Sheet>
  );
}
