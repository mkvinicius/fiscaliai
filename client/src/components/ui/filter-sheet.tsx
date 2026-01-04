import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Filter, X } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetFooter,
} from "@/components/ui/sheet";

export interface FilterOption {
  id: string;
  label: string;
}

interface FilterSheetProps {
  statusOptions?: FilterOption[];
  selectedStatuses?: string[];
  onStatusChange?: (statuses: string[]) => void;
  onClear?: () => void;
  triggerClassName?: string;
}

export function FilterSheet({ 
  statusOptions = [], 
  selectedStatuses = [],
  onStatusChange,
  onClear,
  triggerClassName = ""
}: FilterSheetProps) {
  const [open, setOpen] = useState(false);
  const [localStatuses, setLocalStatuses] = useState<string[]>(selectedStatuses);

  useEffect(() => {
    setLocalStatuses(selectedStatuses);
  }, [selectedStatuses]);

  const handleStatusToggle = (statusId: string) => {
    setLocalStatuses(prev => 
      prev.includes(statusId) 
        ? prev.filter(s => s !== statusId)
        : [...prev, statusId]
    );
  };

  const handleApply = () => {
    onStatusChange?.(localStatuses);
    setOpen(false);
  };

  const handleClear = () => {
    setLocalStatuses([]);
    onStatusChange?.([]);
    onClear?.();
    setOpen(false);
  };

  const hasFilters = localStatuses.length > 0;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button 
          variant="outline" 
          className={`gap-2 h-11 rounded-xl relative ${triggerClassName}`}
          data-testid="button-filter"
        >
          <Filter className="h-4 w-4" /> 
          Filtrar
          {selectedStatuses.length > 0 && (
            <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              {selectedStatuses.length}
            </span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[300px] sm:w-[380px]">
        <SheetHeader className="pb-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </SheetTitle>
          <SheetDescription>
            Selecione os filtros para refinar a busca
          </SheetDescription>
        </SheetHeader>
        
        <div className="py-6 space-y-6">
          {statusOptions.length > 0 && (
            <div className="space-y-4">
              <Label className="text-sm font-semibold">Status</Label>
              <div className="space-y-3">
                {statusOptions.map((option) => (
                  <div key={option.id} className="flex items-center gap-3">
                    <Checkbox 
                      id={option.id}
                      checked={localStatuses.includes(option.id)}
                      onCheckedChange={() => handleStatusToggle(option.id)}
                      data-testid={`checkbox-filter-${option.id}`}
                    />
                    <Label 
                      htmlFor={option.id} 
                      className="text-sm font-normal cursor-pointer"
                    >
                      {option.label}
                    </Label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <SheetFooter className="flex-row gap-3 border-t pt-4">
          <Button 
            variant="outline" 
            className="flex-1 gap-2"
            onClick={handleClear}
            data-testid="button-clear-filters"
          >
            <X className="h-4 w-4" />
            Limpar
          </Button>
          <Button 
            className="flex-1"
            onClick={handleApply}
            data-testid="button-apply-filters"
          >
            Aplicar {hasFilters && `(${localStatuses.length})`}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
