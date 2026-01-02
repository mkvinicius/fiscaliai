import { useState } from "react";
import { useLocation } from "wouter";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";

export default function NewRFQ() {
  const [_, setLocation] = useLocation();
  const { createRFQ, currentUser, products, orgs } = useApp();
  const [isLoading, setIsLoading] = useState(false);
  
  const [selectedItems, setSelectedItems] = useState<{productId: string, qty: number, notes: string}[]>([]);
  const [selectedSuppliers, setSelectedSuppliers] = useState<string[]>([]);

  // Filter suppliers
  const suppliers = orgs.filter(o => o.type === 'supplier');

  const handleAddItem = () => {
    if (products.length > 0) {
      setSelectedItems([...selectedItems, { productId: products[0].id, qty: 1, notes: '' }]);
    }
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...selectedItems];
    newItems.splice(index, 1);
    setSelectedItems(newItems);
  };

  const handleUpdateItem = (index: number, field: string, value: any) => {
    const newItems = [...selectedItems];
    newItems[index] = { ...newItems[index], [field]: value };
    setSelectedItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (selectedItems.length === 0) return;
    
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    
    setTimeout(() => {
      createRFQ({
        id: `rfq-${Date.now()}`,
        orgId: currentUser!.currentOrgId,
        title: formData.get("title") as string,
        dueDate: formData.get("dueDate") as string,
        status: 'open',
        createdAt: new Date().toISOString(),
        items: selectedItems.map((item, idx) => ({
          id: `rfq-item-${idx}`,
          productId: item.productId,
          quantity: item.qty,
          unit: products.find(p => p.id === item.productId)?.unit || 'units',
          notes: item.notes
        })),
        supplierIds: selectedSuppliers
      });
      setIsLoading(false);
      setLocation("/app/buyer/rfqs");
    }, 800);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold font-display">Create RFQ</h1>
          <p className="text-muted-foreground">Request quotes from suppliers.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="title">RFQ Title</Label>
              <Input id="title" name="title" required placeholder="e.g. Q3 Office Supplies Restock" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dueDate">Response Due Date</Label>
              <Input id="dueDate" name="dueDate" type="date" required />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Line Items</CardTitle>
            <Button type="button" size="sm" onClick={handleAddItem}>
              <Plus className="mr-2 h-4 w-4" /> Add Item
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {selectedItems.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                No items added. Click "Add Item" to start.
              </div>
            ) : (
              selectedItems.map((item, index) => (
                <div key={index} className="flex gap-4 items-start p-4 border rounded-lg bg-secondary/10">
                  <div className="flex-1 space-y-2">
                    <Label>Product</Label>
                    <Select 
                      value={item.productId} 
                      onValueChange={(val) => handleUpdateItem(index, 'productId', val)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select product" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map(p => (
                          <SelectItem key={p.id} value={p.id}>{p.name} ({p.sku})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-24 space-y-2">
                    <Label>Qty</Label>
                    <Input 
                      type="number" 
                      value={item.qty} 
                      onChange={(e) => handleUpdateItem(index, 'qty', Number(e.target.value))} 
                    />
                  </div>
                   <div className="flex-1 space-y-2">
                    <Label>Notes (Optional)</Label>
                    <Input 
                      placeholder="Specific requirements..."
                      value={item.notes} 
                      onChange={(e) => handleUpdateItem(index, 'notes', e.target.value)} 
                    />
                  </div>
                  <Button 
                    type="button" 
                    variant="ghost" 
                    size="icon" 
                    className="mt-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={() => handleRemoveItem(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Select Suppliers</CardTitle>
            <CardDescription>Who should receive this request?</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {suppliers.map(supplier => (
                <div key={supplier.id} className="flex items-start space-x-3 p-4 border rounded-lg hover:bg-secondary/20 transition-colors">
                  <Checkbox 
                    id={supplier.id} 
                    checked={selectedSuppliers.includes(supplier.id)}
                    onCheckedChange={(checked) => {
                      if (checked) setSelectedSuppliers([...selectedSuppliers, supplier.id]);
                      else setSelectedSuppliers(selectedSuppliers.filter(id => id !== supplier.id));
                    }}
                  />
                  <div className="space-y-1">
                    <Label htmlFor={supplier.id} className="font-medium cursor-pointer">
                      {supplier.name}
                    </Label>
                    <p className="text-xs text-muted-foreground">{supplier.cnpj}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => window.history.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading || selectedItems.length === 0 || selectedSuppliers.length === 0}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Send RFQ
          </Button>
        </div>
      </form>
    </div>
  );
}
