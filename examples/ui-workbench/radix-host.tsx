import * as Dialog from "@radix-ui/react-dialog";
import {
  forwardRef,
  type ButtonHTMLAttributes,
  type ComponentProps,
} from "react";
import type { ShadcnComponents } from "sindre/ui/react";

/** A minimal shadcn-compatible host backed by the real Radix primitives. */
const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: string; size?: string }
>(function Button({ variant, size, ...props }, ref) {
  return (
    <button
      {...props}
      ref={ref}
      data-host-variant={variant}
      data-host-size={size}
    />
  );
});
function Content({
  children,
  showCloseButton = true,
  ...props
}: ComponentProps<typeof Dialog.Content> & { showCloseButton?: boolean }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="sw-host-shade" />
      <Dialog.Content {...props} className="sw-host-dialog">
        {children}
        {showCloseButton && <Dialog.Close aria-label="关闭">×</Dialog.Close>}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
export const radixHost = {
  Button,
  Dialog: Dialog.Root,
  DialogContent: Content,
  DialogTitle: Dialog.Title,
  DialogDescription: Dialog.Description,
  DialogHeader: "header",
  DialogFooter: "footer",
} as unknown as ShadcnComponents;
