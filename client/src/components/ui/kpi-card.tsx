import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface KPICardProps {
  title: string;
  value: string | number;
  description?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
  iconClassName?: string;
  "data-testid"?: string;
}

export function KPICard({ 
  title, 
  value, 
  description, 
  icon: Icon, 
  trend, 
  className,
  iconClassName,
  "data-testid": testId
}: KPICardProps) {
  return (
    <Card className={cn(
      "relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 group",
      className
    )} data-testid={testId}>
      <CardContent className="p-3 sm:p-4 lg:p-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-2 sm:gap-0">
          <div className="flex flex-col items-center sm:items-start gap-1 sm:gap-2 lg:gap-3 text-center sm:text-left order-2 sm:order-1">
            <p className="text-[10px] sm:text-xs lg:text-sm font-medium text-muted-foreground tracking-wide">
              {title}
            </p>
            <div className="flex items-baseline gap-1 sm:gap-2">
              <span className="text-xl sm:text-2xl lg:text-3xl font-bold font-display tracking-tight">
                {value}
              </span>
              {trend && (
                <span className={cn(
                  "inline-flex items-center text-[10px] sm:text-xs font-semibold px-1.5 sm:px-2 py-0.5 rounded-full",
                  trend.isPositive 
                    ? "bg-success/10 text-success" 
                    : "bg-destructive/10 text-destructive"
                )}>
                  {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
                </span>
              )}
            </div>
            {description && (
              <p className="text-[10px] sm:text-xs text-muted-foreground hidden sm:block">
                {description}
              </p>
            )}
          </div>
          <div className={cn(
            "h-10 w-10 sm:h-10 sm:w-10 lg:h-12 lg:w-12 rounded-xl sm:rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110 order-1 sm:order-2 shrink-0",
            "bg-primary/10 text-primary",
            iconClassName
          )}>
            <Icon className="h-5 w-5 sm:h-5 sm:w-5 lg:h-6 lg:w-6" />
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-primary/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      </CardContent>
    </Card>
  );
}
