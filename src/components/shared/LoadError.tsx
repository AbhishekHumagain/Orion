import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";

/**
 * Says that a page's data did not load.
 *
 * Without it a failed request looks exactly like having nothing: "No users found",
 * "0 lessons", an empty table. That is worse than an error, because it is believable.
 */
export function LoadError({ what = "this page" }: { what?: string }) {
  return (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      <ExclamationTriangleIcon className="w-5 h-5 flex-shrink-0" />
      <span>
        Some of {what} could not be loaded, so what you see may be incomplete.{" "}
        <button onClick={() => window.location.reload()} className="font-semibold underline">
          Reload
        </button>
      </span>
    </div>
  );
}
