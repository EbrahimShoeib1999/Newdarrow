import * as React from "react";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableRow, TableCaption } from "@/components/ui/table";

export interface PlatformColumn<T> {
  key: string;
  header: React.ReactNode;
  cell: (row: T, rowIndex: number) => React.ReactNode;
  align?: "start" | "center" | "end";
}

interface PlatformDataTableProps<T extends { id: string }> {
  columns: PlatformColumn<T>[];
  children?: React.ReactNode;
  caption?: string;
  className?: string;
}

export function PlatformDataTable<T extends { id: string }>({
  columns,
  children,
  caption,
  className,
}: PlatformDataTableProps<T>) {
  return (
    <Table className={cn("w-full caption-bottom text-sm", className)}>
      {caption && <TableCaption>{caption}</TableCaption>}
      <TableHead>
        <TableRow>
          {columns.map((column) => (
            <TableHead
              key={column.key}
              className={
                column.align === "end"
                  ? "text-end"
                  : column.align === "center"
                    ? "text-center"
                    : "text-start"
              }
            >
              {column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>{children}</TableBody>
    </Table>
  );
}

export default PlatformDataTable;
