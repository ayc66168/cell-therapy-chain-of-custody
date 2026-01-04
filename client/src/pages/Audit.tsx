import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, Search, Download, Filter } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useState } from "react";

export default function Audit() {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterAction, setFilterAction] = useState<string>("");

  const auditQuery = trpc.audit.list.useQuery({ limit: 200, offset: 0 });

  const filteredAudit = auditQuery.data?.filter((record) => {
    const matchesSearch = record.entityType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.fieldName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.entityId.toString().includes(searchQuery);
    const matchesFilter = !filterAction || record.action === filterAction;
    return matchesSearch && matchesFilter;
  }) || [];

  const actions = Array.from(new Set(auditQuery.data?.map(r => r.action) || []));

  const getActionColor = (action: string): string => {
    switch (action) {
      case "create":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "update":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "delete":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  const handleExport = () => {
    const csv = [
      ["Entity Type", "Entity ID", "Action", "Field Name", "Old Value", "New Value", "Changed By", "Changed At", "Reason Code"],
      ...filteredAudit.map(r => [
        r.entityType,
        r.entityId,
        r.action,
        r.fieldName || "",
        r.oldValue || "",
        r.newValue || "",
        r.changedById,
        new Date(r.changedAt).toISOString(),
        r.reasonCode || ""
      ])
    ].map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-trail-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Audit Trail</h1>
            <p className="text-muted-foreground">Immutable record of all system changes for compliance</p>
          </div>
          <Button onClick={handleExport} className="gap-2" variant="outline">
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>

        {/* Search and Filter */}
        <Card className="mb-8">
          <CardContent className="pt-6">
            <div className="space-y-4">
              <div className="flex gap-2">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by entity type, field name, or ID..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              {actions.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <Button
                    variant={filterAction === "" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setFilterAction("")}
                  >
                    All Actions
                  </Button>
                  {actions.map((action) => (
                      <Button
                        key={action}
                        variant={filterAction === action ? "default" : "outline"}
                        size="sm"
                        onClick={() => setFilterAction(action)}
                      >
                      {action}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Audit Records */}
        {auditQuery.isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : filteredAudit.length > 0 ? (
          <div className="space-y-4">
            {filteredAudit.map((record) => (
              <Card key={record.id}>
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={`${getActionColor(record.action)} capitalize`}>
                            {record.action}
                          </Badge>
                          <span className="text-sm font-semibold">{record.entityType}</span>
                          <span className="text-xs text-muted-foreground font-mono">ID: {record.entityId}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(record.changedAt).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {record.fieldName && (
                      <div className="bg-muted p-3 rounded text-sm space-y-2">
                        <div>
                          <span className="font-semibold">Field:</span> {record.fieldName}
                        </div>
                        {record.oldValue && (
                          <div className="font-mono text-xs">
                            <span className="text-red-600 dark:text-red-400">Old:</span> {record.oldValue}
                          </div>
                        )}
                        {record.newValue && (
                          <div className="font-mono text-xs">
                            <span className="text-green-600 dark:text-green-400">New:</span> {record.newValue}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <div>
                        <span>Changed by User ID: {record.changedById}</span>
                        {record.systemSource && <span> • Source: {record.systemSource}</span>}
                      </div>
                      {record.reasonCode && (
                        <div className="bg-blue-50 dark:bg-blue-900/20 px-2 py-1 rounded text-blue-700 dark:text-blue-300">
                          Reason: {record.reasonCode}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">
                {searchQuery || filterAction ? "No audit records match your search" : "No audit records found"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
