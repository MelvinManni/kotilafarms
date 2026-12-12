"use client";
// Form modal on desktop, bottom sheet on phones (unless `variant` says otherwise); closes on Escape or the backdrop
import { useRef, type ReactNode } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Dialog, DialogDescription, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { IconButton } from "@/components/kotila/icon-button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/utils/cn";

type SheetProps = {
  title: ReactNode;
  description?: ReactNode;
  open?: boolean;
  variant?: "modal" | "sheet";
  wide?: boolean;
  // Shows a round back button before the title (step flows)
  onBack?: () => void;
  onClose?: () => void;
  footer?: ReactNode;
  children?: ReactNode;
};

export function Sheet({ title, description, open = true, variant, wide, onBack, onClose, footer, children }: SheetProps) {
  const phone = useMediaQuery("(max-width: 639px)");
  const sheet = (variant ?? (phone ? "sheet" : "modal")) === "sheet";
  // Focus the panel itself on open, so the close button's tooltip doesn't pop up
  const popupRef = useRef<HTMLDivElement>(null);
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose?.()}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Popup
          ref={popupRef}
          initialFocus={popupRef}
          tabIndex={-1}
          className={cn(
            "fixed z-50 flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-hidden bg-popover text-foreground outline-none ring-1 ring-foreground/10 ease-out-strong data-open:animate-in data-open:duration-200 data-closed:animate-out data-closed:duration-150",
            sheet
              ? "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-3xl ease-drawer data-open:duration-300 data-open:slide-in-from-bottom data-closed:slide-out-to-bottom"
              : "top-1/2 left-1/2 max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-4xl sm:max-w-135 data-open:fade-in-0 data-open:zoom-in-95 data-closed:fade-out-0 data-closed:zoom-out-95",
            !sheet && wide && "sm:max-w-180",
          )}
        >
          {sheet ? <span className="mt-2.5 h-1 w-10 shrink-0 self-center rounded-full bg-border-strong" aria-hidden /> : null}
          <div className={cn("flex shrink-0 items-center justify-between gap-4 border-b border-border-soft px-6 py-4", sheet && "px-5 pt-3")}>
            {onBack ? <IconButton icon="chevron-left" label="Back" variant="ghost" onClick={onBack} tooltipPlacement="below" /> : null}
            <div className="min-w-0 grow">
              <DialogTitle className="m-0 font-sans text-title-6 font-medium text-balance">{title}</DialogTitle>
              {description ? <DialogDescription className="mt-1 font-reading text-body-dense text-fg-secondary">{description}</DialogDescription> : null}
            </div>
            <IconButton icon="x" label="Close" variant="ghost" onClick={onClose} tooltipPlacement="below" />
          </div>
          <div className={cn("flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5 scroll-thin", sheet && "px-5")}>{children}</div>
          {footer ? (
            <div className={cn("flex shrink-0 flex-wrap justify-end gap-3 border-t border-border-soft bg-surface-subtle px-6 py-4", sheet && "flex-col-reverse flex-nowrap px-5 pb-safe-bottom-6 *:w-full")}>
              {footer}
            </div>
          ) : null}
        </DialogPrimitive.Popup>
      </DialogPortal>
    </Dialog>
  );
}
