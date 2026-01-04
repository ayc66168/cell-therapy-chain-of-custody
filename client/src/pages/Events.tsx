import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Loader2, Plus, Search, Eye, Filter } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useState } from "react";

export default function Events() {
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("");

  const eventsQuery = trpc.cocEvent.list.useQuery({ limit: 100, offset: 0 });

  const filteredEvents = eventsQuery.data?.filter((event) => {
    const matchesSearch = event.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.eventType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      event.id.toString().includes(searchQuery);
    const matchesFilter = !filterType || event.eventType === filterType;
    return matchesSearch && matchesFilter;
  }) || [];

  const eventTypes = Array.from(new Set(eventsQuery.data?.map(e => e.eventType) || []));

  const getEventTypeColor = (type: string): string => {
    const colors: Record<string, string> = {
      "collection_occurred": "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      "chain_of_identity_verified": "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      "product_shipped": "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
      "product_received": "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      "product_inspected_accepted": "bg-cyan-100 text-cyan-800 dark:bg-cyan-900 dark:text-cyan-200",
      "product_quarantined_released": "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200",
      "product_administered": "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200",
      "custody_gap": "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    };
    return colors[type] || "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Events</h1>
            <p className="text-muted-foreground">Chain of Custody event tracking and management</p>
          </div>
          <Button onClick={() => setLocation("/events/new")} className="gap-2">
            <Plus className="w-4 h-4" />
            Record Event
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
                    placeholder="Search events by type or description..."
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
              </div>
              {eventTypes.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <Button
                    variant={filterType === "" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setFilterType("")}
                  >
                    All Events
                  </Button>
                  {eventTypes.map((type) => (
                    <Button
                      key={type}
                      variant={filterType === type ? "default" : "outline"}
                      size="sm"
                      onClick={() => setFilterType(type)}
                      className="text-xs"
                    >
                      {type.replace(/_/g, " ")}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Events List */}
        {eventsQuery.isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className="space-y-4">
            {filteredEvents.map((event) => (
              <Card
                key={event.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => setLocation(`/events/${event.id}`)}
              >
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className={getEventTypeColor(event.eventType)}>
                          {event.eventType.replace(/_/g, " ").toUpperCase()}
                        </Badge>
                        <Badge variant="outline">{event.eventStatus}</Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mb-2">
                        {new Date(event.eventTimestamp).toLocaleString()}
                      </div>
                      {event.description && (
                        <p className="text-sm text-foreground line-clamp-2">
                          {event.description}
                        </p>
                      )}
                      <div className="text-xs text-muted-foreground mt-2">
                        Material ID: {event.materialId} | Event ID: {event.id}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-2 shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLocation(`/events/${event.id}`);
                      }}
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground mb-4">
                {searchQuery || filterType ? "No events match your search" : "No events recorded yet"}
              </p>
              <Button onClick={() => setLocation("/events/new")} className="gap-2">
                <Plus className="w-4 h-4" />
                Record First Event
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
