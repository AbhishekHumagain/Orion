import { Switch } from "@headlessui/react";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { Card } from "@/components/ui/Card";
import { Table } from "@/components/ui/Table";
import { cn } from "@/lib/utils";
import { useFeatureFlags, useSetFeatureFlag } from "../hooks/useFeatureFlags";
import type { FeatureFlag, PlatformFeature } from "@/types";

const FEATURES: Record<PlatformFeature, { label: string; description: string }> = {
  Playground: { label: "Programming Concepts", description: "Lessons, code examples, challenges and quizzes. Also covers Analytics." },
  Uml:        { label: "UML Diagram",          description: "The PlantUML diagram editor." },
  Srs:        { label: "SRS Builder",          description: "Software requirements documents." },
  Wbs:        { label: "WBS Planner",          description: "Work breakdown structures." },
};

function Toggle({
  checked, onChange, label, disabled = false,
}: { checked: boolean; onChange?: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <Switch
      checked={checked}
      onChange={onChange ?? (() => {})}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2",
        checked ? "bg-primary-600" : "bg-slate-300",
        disabled && "opacity-50 cursor-not-allowed",
      )}
    >
      <span className={cn(
        "inline-block h-4 w-4 rounded-full bg-white shadow transition-transform",
        checked ? "translate-x-6" : "translate-x-1",
      )} />
    </Switch>
  );
}

export function AdminFeaturesPage() {
  const { data: flags = [], isLoading, isError } = useFeatureFlags();
  const setFlag = useSetFeatureFlag();

  const change = (flag: FeatureFlag, role: "student" | "teacher", on: boolean) =>
    setFlag.mutate({
      feature:        flag.feature,
      studentEnabled: role === "student" ? on : flag.studentEnabled,
      teacherEnabled: role === "teacher" ? on : flag.teacherEnabled,
    });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="heading-2">Feature Flags</h1>
        <p className="body-sm text-slate-500 mt-1">
          Switch parts of the platform on or off for students and for teachers. A change applies
          straight away; nothing anyone has created is deleted.
        </p>
      </div>

      {isError ? (
        <Card variant="bordered">
          <div className="flex items-center gap-3 text-sm text-slate-600">
            <ExclamationTriangleIcon className="w-5 h-5 text-amber-500 flex-shrink-0" />
            The settings could not be loaded. Reload the page to try again.
          </div>
        </Card>
      ) : (
        <Card variant="bordered" padding="none">
          <Table loading={isLoading}>
            <Table.Head>
              <Table.Row>
                <Table.Th>Feature</Table.Th>
                <Table.Th className="text-center">Students</Table.Th>
                <Table.Th className="text-center">Teachers</Table.Th>
                <Table.Th className="text-center">Administrators</Table.Th>
              </Table.Row>
            </Table.Head>
            <Table.Body>
              {flags.map((flag) => {
                const meta = FEATURES[flag.feature] ?? { label: flag.feature, description: "" };
                return (
                  <Table.Row key={flag.feature}>
                    <Table.Td>
                      <p className="font-medium text-slate-800">{meta.label}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{meta.description}</p>
                    </Table.Td>
                    <Table.Td className="text-center">
                      <Toggle
                        checked={flag.studentEnabled}
                        onChange={(on) => change(flag, "student", on)}
                        label={`${meta.label} for students`}
                      />
                    </Table.Td>
                    <Table.Td className="text-center">
                      <Toggle
                        checked={flag.teacherEnabled}
                        onChange={(on) => change(flag, "teacher", on)}
                        label={`${meta.label} for teachers`}
                      />
                    </Table.Td>
                    <Table.Td className="text-center">
                      <Toggle checked disabled label={`${meta.label} for administrators (always on)`} />
                    </Table.Td>
                  </Table.Row>
                );
              })}
            </Table.Body>
          </Table>
        </Card>
      )}

      <p className="text-xs text-slate-400">
        Administrators always keep access, so a feature can never be switched off for the people
        who would switch it back on.
      </p>
    </div>
  );
}
