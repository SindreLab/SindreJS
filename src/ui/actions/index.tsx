"use client";

import {
  forwardRef,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useShadcnComponents } from "../shadcn.js";
import { cn } from "../styles.js";

export type ActionTone = "neutral" | "primary" | "danger" | "quiet";

export interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ActionTone;
  /** Keeps the accessible label and box size stable; prevents a second submission. */
  loading?: boolean;
}

const fallback = {
  neutral: "border-input bg-background text-foreground hover:bg-muted",
  primary: "border-transparent bg-primary text-primary-foreground",
  danger: "border-transparent bg-destructive text-destructive-foreground",
  quiet:
    "border-transparent bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
} satisfies Record<ActionTone, string>;
const hostVariant = {
  neutral: "outline",
  primary: "default",
  danger: "destructive",
  quiet: "ghost",
} as const;

/** Touch engines may defer native :active until the synthesized click. No component state or timers. */
function touchContact(props: ActionButtonProps): ButtonHTMLAttributes<HTMLButtonElement> {
  const release = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const button = e.currentTarget;
    if (e.pointerType === "touch" && e.isPrimary && button.dataset.sindreContact === "held") {
      // Retain the input modality so the follow-up synthetic :active does not replay it.
      button.dataset.sindreContact = "released";
    }
  };
  return {
    onPointerDown(e) {
      props.onPointerDown?.(e);
      const button = e.currentTarget;
      if (e.pointerType !== "touch") {
        delete button.dataset.sindreContact;
      } else if (
        e.isPrimary && !e.defaultPrevented && !button.disabled &&
        button.getAttribute("aria-busy") !== "true" &&
        button.getAttribute("aria-disabled") !== "true"
      ) {
        button.dataset.sindreContact = "held";
      }
    },
    onPointerUp(e) {
      release(e);
      props.onPointerUp?.(e);
    },
    onPointerCancel(e) {
      release(e);
      props.onPointerCancel?.(e);
    },
    onLostPointerCapture(e) {
      release(e);
      props.onLostPointerCapture?.(e);
    },
    onKeyDown(e) {
      if (e.key === " " || e.key === "Enter") delete e.currentTarget.dataset.sindreContact;
      props.onKeyDown?.(e);
    },
  };
}

/** A native button (or the host Button), including its ref, form and keyboard contracts.
 * Use aria-pressed for toggle actions. Styling is opt-in: import sindre/ui/controls.css once.
 */
export const ActionButton = forwardRef<HTMLButtonElement, ActionButtonProps>(
  function ActionButton(
    {
      tone = "neutral",
      loading = false,
      className,
      disabled,
      type = "button",
      children,
      ...props
    },
    ref,
  ) {
    const Host = useShadcnComponents()?.Button;
    const Component = Host ?? "button";
    return (
      <Component
        {...(Host ? { variant: hostVariant[tone], size: "sm" } : {})}
        {...props}
        {...touchContact(props)}
        ref={ref}
        type={type}
        data-sindre-action=""
        data-tone={tone}
        aria-busy={loading || props["aria-busy"]}
        disabled={disabled || loading}
        className={cn(
          !Host && [
            "relative inline-flex min-h-8 items-center justify-center gap-2 rounded-md border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50",
            fallback[tone],
          ],
          className,
        )}
      >
        <span
          data-sindre-action-label=""
          className="inline-flex items-center justify-center gap-[inherit]"
        >
          {children}
        </span>
        {loading && (
          <span
            aria-hidden="true"
            data-sindre-action-spinner=""
            className="absolute bottom-px h-0.5 w-2/5 rounded bg-current"
          />
        )}
      </Component>
    );
  },
);

/** Icon-only action. The accessible name belongs to the button, not the SVG or a tooltip. */
export interface IconButtonProps extends Omit<ActionButtonProps, "aria-label"> {
  "aria-label": string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton({ children, ...props }, ref) {
    return <ActionButton {...props} ref={ref} data-sindre-part="icon-button">
      <span aria-hidden="true" className="inline-flex">{children}</span>
    </ActionButton>;
  },
);

/** A labelled group of native tab stops. Groups wrap; they are not ARIA toolbars or radio groups. */
export function ActionGroup({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="group"
      {...props}
      data-sindre-action-group=""
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-1",
        className,
      )}
    />
  );
}
