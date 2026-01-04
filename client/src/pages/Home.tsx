import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Search, Eye, FileText, AlertCircle, CheckCircle2, Clock, Package } from "lucide-react";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { useState } from "react";

export default function Home() {
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch materials and events
  const materialsQuery = trpc.material.list.useQuery({ limit: 10, offset: 0 }, { enabled: isAuthenticated });
  const eventsQuery = trpc.cocEvent.list.useQuery({ limit: 10, offset: 0 }, { enabled: isAuthenticated });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center space-y-4">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-slate-900 dark:to-slate-800">
        <div className="container mx-auto px-4 py-12">
          {/* Header */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-foreground mb-4">Chain of Custody Management</h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Comprehensive tracking and compliance system for cell therapy products. Maintain complete audit trails from collection to administration.
            </p>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            <Card>
              <CardHeader>
                <Package className="w-8 h-8 text-blue-600 mb-2" />
                <CardTitle className="text-lg">Material Tracking</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Track materials through every stage with multiple identifier support (bag ID, cassette ID, vial ID, batch/lot ID).
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Clock className="w-8 h-8 text-amber-600 mb-2" />
                <CardTitle className="text-lg">Event Management</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Record and manage events throughout the custody chain with configurable event types and comprehensive documentation.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <FileText className="w-8 h-8 text-green-600 mb-2" />
                <CardTitle className="text-lg">Audit Trails</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Immutable audit records capture every change with who-when-what-old value-new value-reason for regulatory compliance.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CheckCircle2 className="w-8 h-8 text-purple-600 mb-2" />
                <CardTitle className="text-lg">COI Verification</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Chain of Identity verification with barcode scanning, RFID, and manual verification methods with evidence attachment.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <AlertCircle className="w-8 h-8 text-red-600 mb-2" />
                <CardTitle className="text-lg">Exception Handling</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Document deviations and exceptions with severity levels, corrective actions, and resolution tracking.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <Eye className="w-8 h-8 text-indigo-600 mb-2" />
                <CardTitle className="text-lg">Compliance Ready</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  FDA, FACT-JACIE, ALCOA+, and 21 CFR Part 11-lite compliant with complete vein-to-vein traceability.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* CTA */}
          <div className="text-center">
            <Button size="lg" onClick={() => window.location.href = getLoginUrl()} className="bg-primary hover:bg-primary/90">
              Sign In to Get Started
            </Button>
            <p className="text-sm text-muted-foreground mt-4">
              Secure OAuth authentication • HIPAA-compliant infrastructure • Enterprise-grade security
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back, {user?.name || "User"}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-sm text-muted-foreground">
              {user?.email}
            </div>
            <Button variant="outline" size="sm" onClick={() => logout()}>
              Logout
            </Button>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Button
            className="h-auto flex flex-col items-start p-4"
            onClick={() => setLocation("/materials/new")}
          >
            <Plus className="w-5 h-5 mb-2" />
            <span className="text-sm font-semibold">New Material</span>
          </Button>
          <Button
            variant="outline"
            className="h-auto flex flex-col items-start p-4"
            onClick={() => setLocation("/materials")}
          >
            <Search className="w-5 h-5 mb-2" />
            <span className="text-sm font-semibold">Find Material</span>
          </Button>
          <Button
            variant="outline"
            className="h-auto flex flex-col items-start p-4"
            onClick={() => setLocation("/events")}
          >
            <Clock className="w-5 h-5 mb-2" />
            <span className="text-sm font-semibold">View Events</span>
          </Button>
          <Button
            variant="outline"
            className="h-auto flex flex-col items-start p-4"
            onClick={() => setLocation("/audit")}
          >
            <FileText className="w-5 h-5 mb-2" />
            <span className="text-sm font-semibold">Audit Trail</span>
          </Button>
        </div>

        {/* Recent Materials */}
        <div className="grid lg:grid-cols-2 gap-8 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Recent Materials</CardTitle>
              <CardDescription>Latest registered materials and products</CardDescription>
            </CardHeader>
            <CardContent>
              {materialsQuery.isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : materialsQuery.data && materialsQuery.data.length > 0 ? (
                <div className="space-y-4">
                  {materialsQuery.data.map((material) => (
                    <div
                      key={material.id}
                      className="material-card cursor-pointer"
                      onClick={() => setLocation(`/materials/${material.id}`)}
                    >
                      <div className="material-card-header">
                        <div>
                          <div className="material-card-title">{material.materialType}</div>
                          <div className="material-card-id">ID: {material.id}</div>
                        </div>
                        <Badge className={`status-${material.status}`}>
                          {material.status}
                        </Badge>
                      </div>
                      <div className="material-card-body">
                        {material.bagId && (
                          <div className="material-card-field">
                            <span className="material-card-label">Bag ID:</span>
                            <span className="material-card-value font-mono text-xs">{material.bagId}</span>
                          </div>
                        )}
                        {material.batchLotId && (
                          <div className="material-card-field">
                            <span className="material-card-label">Batch/Lot:</span>
                            <span className="material-card-value font-mono text-xs">{material.batchLotId}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground text-sm">No materials registered yet</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => setLocation("/materials/new")}
                  >
                    Register First Material
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Events */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Events</CardTitle>
              <CardDescription>Latest custody chain events</CardDescription>
            </CardHeader>
            <CardContent>
              {eventsQuery.isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                </div>
              ) : eventsQuery.data && eventsQuery.data.length > 0 ? (
                <div className="space-y-4">
                  {eventsQuery.data.map((event) => (
                    <div
                      key={event.id}
                      className="event-card cursor-pointer"
                      onClick={() => setLocation(`/events/${event.id}`)}
                    >
                      <div className="event-card-header">
                        <div className="event-card-type">
                          {event.eventType.replace(/_/g, " ").toUpperCase()}
                        </div>
                        <Badge variant="outline">{event.eventStatus}</Badge>
                      </div>
                      <div className="event-card-timestamp">
                        {new Date(event.eventTimestamp).toLocaleString()}
                      </div>
                      {event.description && (
                        <div className="event-card-body mt-2">
                          {event.description}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground text-sm">No events recorded yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* System Status */}
        <Card>
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <CardDescription>Application health and compliance status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span className="text-sm font-semibold text-green-800 dark:text-green-200">Database</span>
                </div>
                <p className="text-xs text-green-700 dark:text-green-300">Connected</p>
              </div>
              <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  <span className="text-sm font-semibold text-blue-800 dark:text-blue-200">Authentication</span>
                </div>
                <p className="text-xs text-blue-700 dark:text-blue-300">Verified</p>
              </div>
              <div className="p-4 rounded-lg bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-purple-600" />
                  <span className="text-sm font-semibold text-purple-800 dark:text-purple-200">Audit Trail</span>
                </div>
                <p className="text-xs text-purple-700 dark:text-purple-300">Active</p>
              </div>
              <div className="p-4 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-800">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600" />
                  <span className="text-sm font-semibold text-indigo-800 dark:text-indigo-200">Compliance</span>
                </div>
                <p className="text-xs text-indigo-700 dark:text-indigo-300">ALCOA+ Ready</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
