import { Headset, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { NavLink, useMatch, useResolvedPath } from "react-router";

import { PILL_SPRING } from "@shared/lib/motion";
import { useNavItems } from "@widgets/app-shell/nav-items";
import { useSupport } from "@widgets/support/use-support";

// A floating pill: the prototype's liquid-glass capsule across the screen, 16px off the sides; off the bottom it sits in
// the iOS home-indicator inset (16px where there is none), as the native floating tab bar, not 16px above it. The slot
// is click-through so taps beside the capsule reach the content. main's 96px bottom padding is the 64px capsule with
// 16px on both sides, so the last card scrolls clear of it. Icon-only, as the designer's bar: each tab shares the width
// equally and names itself to assistive tech with aria-label. One layout animation drives the whole bar: the active
// glass selection glides between tabs on the same spring as the icons.
const TAB_SLOT = "relative isolate flex min-w-0 flex-auto";
const TAB = "flex min-h-[50px] w-full min-w-0 items-center justify-center rounded-full";

type TabProps = { label: string; to: string; end: boolean; icon: LucideIcon };

function NavTab({ label, to, end, icon: Icon }: TabProps) {
  // NavLink's rule: the path itself, or below it unless `end`
  const isActive = useMatch({ path: useResolvedPath(to).pathname, end }) !== null;
  return (
    <motion.div layout transition={PILL_SPRING} className={TAB_SLOT}>
      {isActive && (
        <motion.span
          layoutId="bottom-nav-active-pill"
          className="bottom-nav-selection absolute inset-0 -z-10 rounded-full"
          transition={PILL_SPRING}
        />
      )}
      <NavLink to={to} end={end} aria-label={label} data-active={isActive} className={`${TAB} bottom-nav-tab`}>
        <motion.span layout="position" transition={PILL_SPRING} className="bottom-nav-icon flex shrink-0">
          <Icon className="size-[22px]" strokeWidth={isActive ? 2.5 : 2.25} />
        </motion.span>
      </NavLink>
    </motion.div>
  );
}

function SupportTab({ support }: { support: ReturnType<typeof useSupport> }) {
  const { t } = useTranslation();
  // nowhere to send anyone: no tab
  if (!support.available) return null;
  return (
    <>
      {/* in the same layout pass as the tabs */}
      <motion.div layout transition={PILL_SPRING} className={TAB_SLOT}>
        <button type="button" onClick={support.open} aria-label={t("help.support")} className={`${TAB} bottom-nav-tab`}>
          <motion.span layout="position" transition={PILL_SPRING} className="bottom-nav-icon flex shrink-0">
            <Headset className="size-[22px]" strokeWidth={2.25} />
          </motion.span>
        </button>
      </motion.div>
      {support.dialog}
    </>
  );
}

// inputs that bring up no keyboard
const NO_KEYBOARD_INPUTS = new Set(["checkbox", "radio", "button", "submit", "reset", "range", "color", "file", "image"]);

function bringsKeyboard(el: Element | null): boolean {
  if (el instanceof HTMLTextAreaElement) return !el.readOnly;
  if (el instanceof HTMLInputElement) return !el.readOnly && !NO_KEYBOARD_INPUTS.has(el.type);
  return el instanceof HTMLElement && el.isContentEditable;
}

/** A touch screen's keyboard is up: a text field has focus. Read from focus rather than the viewport's height, which
 *  iOS, Android and Telegram each report differently. */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    // after the event: focus moving from one field to the next passes through the body
    const update = () => queueMicrotask(() => setOpen(bringsKeyboard(document.activeElement)));
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, []);
  return open;
}

export function BottomNav({ hidden }: { hidden: boolean }) {
  const { t } = useTranslation();
  const navItems = useNavItems();
  const support = useSupport();
  // the keyboard would lift the bar over the field being typed in
  const keyboardOpen = useKeyboardOpen();

  return (
    <nav
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-10 px-4 pb-[max(var(--safe-bottom),16px)] transition-[translate,opacity,visibility] duration-200 lg:hidden ${
        keyboardOpen || hidden ? "invisible translate-y-full opacity-0" : ""
      }`}
    >
      {/* the prototype's calm transparent glass capsule: no labels, just the icons and the sliding selection */}
      <div className="bottom-nav-shell pointer-events-auto relative mx-auto flex w-full max-w-[528px] rounded-full p-1.5">
        {navItems.map(({ key, to, end, icon }) => (
          <NavTab key={key} label={t(`nav.${key}`)} to={to} end={end} icon={icon} />
        ))}
        <SupportTab support={support} />
      </div>
    </nav>
  );
}
