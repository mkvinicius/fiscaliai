import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Loader2, Inbox } from "lucide-react";

interface DataTableProps<T> {
  columns: {
    header: string;
    accessorKey?: keyof T;
    cell?: (row: T) => React.ReactNode;
    className?: string;
    hideOnMobile?: boolean;
  }[];
  data: T[];
  onRowClick?: (row: T) => void;
  isLoading?: boolean;
  emptyMessage?: string;
  mobileCard?: (row: T, index: number) => React.ReactNode;
}

export function DataTable<T>({ columns, data, onRowClick, isLoading, emptyMessage = "Nenhum resultado encontrado.", mobileCard }: DataTableProps<T>) {
  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border/50 bg-card premium-shadow-md p-12">
        <div className="flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Carregando...</span>
        </div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-border/50 bg-card premium-shadow-md p-12">
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="h-14 w-14 rounded-2xl bg-muted/50 flex items-center justify-center">
            <Inbox className="h-7 w-7 text-muted-foreground/50" />
          </div>
          <span className="text-sm text-muted-foreground">{emptyMessage}</span>
        </div>
      </div>
    );
  }

  return (
    <>
      {mobileCard && (
        <div className="md:hidden space-y-3">
          {data.map((row, i) => (
            <div 
              key={i}
              onClick={() => onRowClick?.(row)}
              className={onRowClick ? "cursor-pointer" : ""}
            >
              {mobileCard(row, i)}
            </div>
          ))}
          <div className="flex items-center justify-between py-3 px-1">
            <span className="text-sm text-muted-foreground">
              {data.length} {data.length === 1 ? 'item' : 'itens'}
            </span>
          </div>
        </div>
      )}

      <div className={mobileCard ? "hidden md:block" : ""}>
        <div className="rounded-2xl border border-border/50 bg-card premium-shadow-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent border-b border-border/50 bg-muted/30">
                {columns.filter(col => !col.hideOnMobile).map((col, i) => (
                  <TableHead 
                    key={i} 
                    className={`text-xs font-semibold uppercase tracking-wider text-muted-foreground py-4 ${col.className || ""}`}
                  >
                    {col.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, i) => (
                <TableRow 
                  key={i} 
                  onClick={() => onRowClick?.(row)}
                  className={`
                    border-b border-border/30 last:border-0 
                    transition-colors duration-150
                    ${onRowClick ? "cursor-pointer hover:bg-primary/5" : "hover:bg-muted/30"}
                  `}
                >
                  {columns.filter(col => !col.hideOnMobile).map((col, j) => (
                    <TableCell key={j} className={`py-4 ${col.className || ""}`}>
                      {col.cell 
                        ? col.cell(row) 
                        : (col.accessorKey ? String(row[col.accessorKey]) : null)
                      }
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          {data.length > 0 && (
            <div className="flex items-center justify-between py-4 px-6 border-t border-border/50 bg-muted/20">
              <span className="text-sm text-muted-foreground">
                {data.length} {data.length === 1 ? 'item' : 'itens'}
              </span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" disabled className="h-8 rounded-lg">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm text-muted-foreground px-2">1 de 1</span>
                <Button variant="outline" size="sm" disabled className="h-8 rounded-lg">
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
