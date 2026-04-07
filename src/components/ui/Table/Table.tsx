import { cn } from "@/lib/utils";
import { Spinner } from "../Spinner/Spinner";
import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from "react";

interface TableProps extends HTMLAttributes<HTMLTableElement> {
  loading?:    boolean;
  emptyState?: React.ReactNode;
}

export function Table({ loading, emptyState, className, children, ...props }: TableProps) {
  return (
    <div className="w-full overflow-x-auto rounded-xl border border-surface-border">
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Spinner size="md" className="text-primary-500" />
        </div>
      ) : (
        <table
          className={cn("w-full text-sm border-collapse", className)}
          {...props}
        >
          {children}
        </table>
      )}
      {!loading && emptyState}
    </div>
  );
}

Table.Head = function TableHead({ className, children, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead className={cn("bg-slate-50 border-b border-surface-border", className)} {...props}>
      {children}
    </thead>
  );
};

Table.Body = function TableBody({ className, children, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={cn("divide-y divide-surface-border bg-white", className)} {...props}>
      {children}
    </tbody>
  );
};

Table.Row = function TableRow({ className, children, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={cn("hover:bg-slate-50 transition-colors", className)} {...props}>
      {children}
    </tr>
  );
};

Table.Th = function Th({ className, children, ...props }: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn(
        "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500",
        className
      )}
      {...props}
    >
      {children}
    </th>
  );
};

Table.Td = function Td({ className, children, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td className={cn("px-4 py-3 text-slate-700", className)} {...props}>
      {children}
    </td>
  );
};
