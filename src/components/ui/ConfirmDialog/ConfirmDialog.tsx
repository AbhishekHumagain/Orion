import { Fragment } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { ExclamationTriangleIcon } from "@heroicons/react/24/outline";
import { Button } from "../Button/Button";

interface ConfirmDialogProps {
  open:           boolean;
  onClose:        () => void;
  onConfirm:      () => void;
  title:          string;
  message:        string;
  confirmLabel?:  string;
  cancelLabel?:   string;
  loading?:       boolean;
  /** "danger" (red) or "warning" (amber) — default "danger" */
  intent?:        "danger" | "warning";
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel  = "Cancel",
  loading      = false,
  intent       = "danger",
}: ConfirmDialogProps) {
  const iconBg    = intent === "danger" ? "bg-red-50"     : "bg-amber-50";
  const iconColor = intent === "danger" ? "text-red-500"  : "text-amber-500";

  return (
    <Transition appear show={open} as={Fragment}>
      <Dialog as="div" className="relative z-[60]" onClose={loading ? () => {} : onClose}>
        {/* Backdrop */}
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-200"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" />
        </Transition.Child>

        <div className="fixed inset-0 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-200"
              enterFrom="opacity-0 scale-95"
              enterTo="opacity-100 scale-100"
              leave="ease-in duration-150"
              leaveFrom="opacity-100 scale-100"
              leaveTo="opacity-0 scale-95"
            >
              <Dialog.Panel className="w-full max-w-sm bg-white rounded-2xl shadow-modal p-6">
                {/* Icon + title */}
                <div className="flex items-start gap-4">
                  <span
                    className={`flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full ${iconBg}`}
                  >
                    <ExclamationTriangleIcon className={`w-5 h-5 ${iconColor}`} />
                  </span>
                  <div className="pt-0.5 flex-1">
                    <Dialog.Title className="text-base font-semibold text-slate-900 leading-snug">
                      {title}
                    </Dialog.Title>
                    <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">{message}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-6 flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={onClose}
                    disabled={loading}
                  >
                    {cancelLabel}
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    loading={loading}
                    onClick={onConfirm}
                  >
                    {confirmLabel}
                  </Button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition>
  );
}
