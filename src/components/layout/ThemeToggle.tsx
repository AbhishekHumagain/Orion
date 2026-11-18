import { Menu } from "@headlessui/react";
import { CheckIcon, ComputerDesktopIcon, MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import { cn } from "@/lib/utils";
import { useThemeStore, type ThemePreference } from "@/store";

const OPTIONS: { value: ThemePreference; label: string; icon: typeof SunIcon }[] = [
  { value: "light",  label: "Light",  icon: SunIcon },
  { value: "dark",   label: "Dark",   icon: MoonIcon },
  { value: "system", label: "System", icon: ComputerDesktopIcon },
];

/**
 * Light, dark, or whatever the device is set to.
 *
 * The button shows what is on screen now (a sun or a moon); the menu shows what was
 * chosen, which may be "System".
 */
export function ThemeToggle({ className }: { className?: string }) {
  const preference    = useThemeStore((s) => s.preference);
  const resolved      = useThemeStore((s) => s.resolved);
  const setPreference = useThemeStore((s) => s.setPreference);

  const Current = resolved === "dark" ? MoonIcon : SunIcon;

  return (
    <Menu as="div" className={cn("relative", className)}>
      <Menu.Button
        title="Theme"
        aria-label={`Theme: ${preference}`}
        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 transition-colors"
      >
        <Current className="w-5 h-5" />
      </Menu.Button>

      <Menu.Items className="absolute right-0 mt-2 w-40 origin-top-right bg-white rounded-xl shadow-modal border border-surface-border py-1.5 focus:outline-none z-50">
        {OPTIONS.map(({ value, label, icon: Icon }) => (
          <Menu.Item key={value}>
            {({ active }) => (
              <button
                onClick={() => setPreference(value)}
                role="menuitemradio"
                aria-checked={preference === value}
                className={cn(
                  "flex w-full items-center gap-2.5 px-4 py-2 text-[13px] transition-colors",
                  active ? "bg-slate-50 text-slate-900" : "text-slate-700",
                )}
              >
                <Icon className="w-4 h-4 text-slate-400 flex-shrink-0" />
                <span className="flex-1 text-left">{label}</span>
                {preference === value && <CheckIcon className="w-4 h-4 text-primary-600 flex-shrink-0" />}
              </button>
            )}
          </Menu.Item>
        ))}
      </Menu.Items>
    </Menu>
  );
}
