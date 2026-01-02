import { useState } from "react";
import { useLocation } from "wouter";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function NewProduct() {
  const [_, setLocation] = useLocation();
  const { addProduct, currentUser } = useApp();
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    const formData = new FormData(e.currentTarget);
    
    // Simulate delay
    setTimeout(() => {
      addProduct({
        id: `prod-${Date.now()}`,
        orgId: currentUser!.currentOrgId,
        name: formData.get("name") as string,
        sku: formData.get("sku") as string,
        description: formData.get("description") as string,
        unit: formData.get("unit") as string,
        minQty: Number(formData.get("minQty")),
        targetQty: Number(formData.get("targetQty")),
        currentQty: Number(formData.get("currentQty")),
        price: Number(formData.get("price")),
      });
      setIsLoading(false);
      setLocation("/app/buyer/products");
    }, 800);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold font-display">New Product</h1>
          <p className="text-muted-foreground">Add a new item to your catalog.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product Details</CardTitle>
          <CardDescription>Basic information and inventory rules.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2 md:col-span-1">
                <Label htmlFor="name">Product Name *</Label>
                <Input id="name" name="name" required placeholder="e.g. Steel Pipe 20mm" />
              </div>
              <div className="space-y-2 col-span-2 md:col-span-1">
                <Label htmlFor="sku">SKU / Code *</Label>
                <Input id="sku" name="sku" required placeholder="e.g. SP-20-X" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea id="description" name="description" placeholder="Technical specifications..." />
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-2">
                <Label htmlFor="unit">Unit of Measure *</Label>
                <Input id="unit" name="unit" required placeholder="e.g. kg, m, pcs" />
              </div>
               <div className="space-y-2">
                <Label htmlFor="price">Est. Unit Price</Label>
                <Input id="price" name="price" type="number" step="0.01" placeholder="0.00" />
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t">
              <h3 className="font-medium text-sm">Inventory Rules</h3>
            </div>

            <div className="grid grid-cols-3 gap-4">
               <div className="space-y-2">
                <Label htmlFor="currentQty">Initial Stock</Label>
                <Input id="currentQty" name="currentQty" type="number" defaultValue={0} />
              </div>
               <div className="space-y-2">
                <Label htmlFor="minQty">Min Quantity (Reorder Point)</Label>
                <Input id="minQty" name="minQty" type="number" defaultValue={10} />
              </div>
               <div className="space-y-2">
                <Label htmlFor="targetQty">Target Quantity (Max)</Label>
                <Input id="targetQty" name="targetQty" type="number" defaultValue={100} />
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <Button type="submit" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Create Product
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
