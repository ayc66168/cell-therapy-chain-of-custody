import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, Plus, Search, Eye } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useState } from "react";

export default function Materials() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  const materialsQuery = trpc.material.list.useQuery({ limit: 100, offset: 0 });

  const filteredMaterials = materialsQuery.data?.filter((material) =>
    material.bagId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    material.batchLotId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    material.id.toString().includes(searchQuery)
  ) || [];

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Materials</h1>
            <p className="text-muted-foreground">Manage cell therapy products and materials</p>
          </div>
          <Button onClick={() => setLocation("/materials/new")} className="gap-2">
            <Plus className="w-4 h-4" />
            Register Material
          </Button>
        </div>

        {/* Search */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by Bag ID, Batch/Lot ID, or Material ID..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Materials Grid */}
        {materialsQuery.isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : filteredMaterials.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMaterials.map((material) => (
              <Card
                key={material.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => setLocation(`/materials/${material.id}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{material.materialType}</CardTitle>
                      <CardDescription className="font-mono text-xs">ID: {material.id}</CardDescription>
                    </div>
                    <Badge className={`status-${material.status}`}>
                      {material.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {material.bagId && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Bag ID:</span>
                      <div className="font-mono text-xs mt-1 p-2 rounded bg-muted">
                        {material.bagId}
                      </div>
                    </div>
                  )}
                  {material.batchLotId && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Batch/Lot:</span>
                      <div className="font-mono text-xs mt-1 p-2 rounded bg-muted">
                        {material.batchLotId}
                      </div>
                    </div>
                  )}
                  {material.quantity && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Quantity:</span>
                      <div className="font-semibold">
                        {material.quantity} {material.unit || ""}
                      </div>
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground pt-2 border-t">
                    Created: {new Date(material.createdAt).toLocaleDateString()}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full gap-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLocation(`/materials/${material.id}`);
                    }}
                  >
                    <Eye className="w-4 h-4" />
                    View Details
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground mb-4">
                {searchQuery ? "No materials match your search" : "No materials registered yet"}
              </p>
              <Button onClick={() => setLocation("/materials/new")} className="gap-2">
                <Plus className="w-4 h-4" />
                Register First Material
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
