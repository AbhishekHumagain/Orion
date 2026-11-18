import type { KeyboardEvent } from "react";

/**
 * Props that make a clickable non-button element usable from the keyboard: it joins the
 * tab order, announces itself as a button, and responds to Enter and Space.
 *
 * For cards and rows that are clickable as a whole but hold layout a `<button>` cannot.
 * Returns nothing when there is no handler, so a card that is sometimes static stays
 * out of the tab order.
 */
export function asButton(onClick?: () => void) {
  if (!onClick) return {};

  return {
    role:     "button" as const,
    tabIndex: 0,
    onClick,
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      onClick();
    },
  };
}
