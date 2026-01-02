import { useState } from "react";
import { useApp } from "@/lib/store";
import { DataTable } from "@/components/ui/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Search, Filter, FileText, Eye } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Badge } from "@/components/ui/badge";

export default function RFQList() {
  const { rfqs, currentUser } = useApp();
  const [search, setSearch] = useState("");
  const [_, setLocation] = useLocation();

  const filteredRFQs = rfqs
    .filter(r => r.orgId === currentUser?.currentOrgId)
    .filter(r => r.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold font-display tracking-tight">Requests for Quotation</h1>
          <p className="text-muted-foreground">Manage your sourcing events.</p>
        </div>
        <Link href="/app/buyer/rfqs/new">
          <Button className="gap-2">
            <Plus size={16} /> Create RFQ
          </Button>
        </Link>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search RFQs..." 
            className="pl-9" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" className="gap-2">
          <Filter size={16} /> Filter
        </Button>
      </div>

      <DataTable 
        columns={[
          { header: "Title", accessorKey: "title", className: "font-medium" },
          { 
            header: "Status", 
            cell: (row) => {
              const colors = {
                draft: "bg-slate-100 text-slate-700",
                open: "bg-blue-100 text-blue-700",
                closed: "bg-orange-100 text-orange-700",
                awarded: "bg-green-100 text-green-700",
              };
              return (
                <Badge variant="secondary" className={colors[row.status] || ""}>
                  {row.status.toUpperCase()}
                </Badge>
              )
            }
          },
          { header: "Created", accessorKey: "createdAt", cell: (row) => new Date(row.createdAt).toLocaleDateString() },
          { header: "Due Date", accessorKey: "dueDate", cell: (row) => new Date(row.dueDate).toLocaleDateString() },
          { header: "Items", cell: (row) => row.items.length },
          { header: "Suppliers", cell: (row) => row.supplierIds.length },
          { 
            header: "Actions", 
            cell: (row) => (
              <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setLocation(`/app/buyer/rfqs/${row.id}`); }}>
                <Eye className="h-4 w-4 mr-2" /> View
              </Button>
            ),
            className: "w-[100px]"
          }
        ]}
        data={filteredRFQs}
        onRowClick={(row) => setLocation(`/app/buyer/rfqs/${row.id}`)}
      />
    </div>
  );
}
