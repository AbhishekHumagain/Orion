import { Tab } from "@headlessui/react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface TabItem {
  label:    string;
  content:  ReactNode;
  icon?:    ReactNode;
  disabled?: boolean;
}

interface TabsProps {
  items:       TabItem[];
  variant?:    "underline" | "pill";
  className?:  string;
  defaultIndex?: number;
  onChange?:   (index: number) => void;
}

export function Tabs({ items, variant = "underline", className, defaultIndex = 0, onChange }: TabsProps) {
  return (
    <Tab.Group defaultIndex={defaultIndex} onChange={onChange}>
      <Tab.List
        className={cn(
          "flex",
          variant === "underline"
            ? "border-b border-surface-border gap-1"
            : "bg-slate-100 rounded-lg p-1 gap-1",
          className
        )}
      >
        {items.map((item) => (
          <Tab
            key={item.label}
            disabled={item.disabled}
            className={({ selected }) =>
              cn(
                "outline-none transition-colors duration-150 text-sm font-medium",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                variant === "underline"
                  ? cn(
                      "px-3 py-2 border-b-2 -mb-px",
                      selected
                        ? "border-primary-600 text-primary-700"
                        : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
                    )
                  : cn(
                      "flex-1 px-3 py-1.5 rounded-md",
                      selected
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    )
              )
            }
          >
            <span className="inline-flex items-center gap-1.5">
              {item.icon}
              {item.label}
            </span>
          </Tab>
        ))}
      </Tab.List>

      <Tab.Panels className="mt-4">
        {items.map((item) => (
          <Tab.Panel key={item.label} className="animate-in focus:outline-none">
            {item.content}
          </Tab.Panel>
        ))}
      </Tab.Panels>
    </Tab.Group>
  );
}
