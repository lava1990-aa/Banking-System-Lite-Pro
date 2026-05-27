import {
  useGetAdminStats,
  useAdminListUsers,
  useAdminVerifyUser,
  useListAuditLogs,
  getAdminListUsersQueryKey,
  getGetAdminStatsQueryKey,
  useGetMe,
} from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ShieldCheck, ShieldAlert, Users, Activity, FileText, ClipboardList, AlertTriangle, CheckCircle2, CreditCard, LogIn } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Redirect } from "wouter";
import { useState } from "react";

export function AdminPage() {
  const { data: currentUser, isLoading: loadingMe } = useGetMe();
  const { data: stats, isLoading: loadingStats } = useGetAdminStats();
  const { data: users, isLoading: loadingUsers } = useAdminListUsers();
  const { data: auditLogs, isLoading: loadingLogs } = useListAuditLogs({ limit: 50 });
  const verifyUser = useAdminVerifyUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"users" | "audit">("users");

  if (loadingMe) return <MainLayout><Skeleton className="h-[500px] w-full" /></MainLayout>;

  if (currentUser?.role !== "admin") {
    return <Redirect to="/dashboard" />;
  }

  const handleVerify = (userId: string, status: "verified" | "rejected") => {
    verifyUser.mutate(
      { id: userId, data: { kycStatus: status } },
      {
        onSuccess: () => {
          toast({ title: "User Updated", description: `User KYC status marked as ${status}.` });
          queryClient.invalidateQueries({ queryKey: getAdminListUsersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() });
        },
        onError: () => toast({ title: "Error", description: "Failed to update user status.", variant: "destructive" }),
      },
    );
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  };

  const auditActionMeta: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
    "transaction.created": { label: "Transfer", color: "text-primary", icon: <Activity className="h-3.5 w-3.5" /> },
    "transaction.flagged_velocity": { label: "Velocity Flag", color: "text-yellow-500", icon: <AlertTriangle className="h-3.5 w-3.5" /> },
    "transaction.flagged_large_amount": { label: "Large Amount", color: "text-orange-500", icon: <AlertTriangle className="h-3.5 w-3.5" /> },
    "card.created": { label: "Card Created", color: "text-blue-400", icon: <CreditCard className="h-3.5 w-3.5" /> },
    "card.frozen": { label: "Card Frozen", color: "text-blue-300", icon: <CreditCard className="h-3.5 w-3.5" /> },
    "card.unfrozen": { label: "Card Unfrozen", color: "text-green-400", icon: <CreditCard className="h-3.5 w-3.5" /> },
    "card.deleted": { label: "Card Terminated", color: "text-destructive", icon: <CreditCard className="h-3.5 w-3.5" /> },
    "card.spending_limit_set": { label: "Limit Set", color: "text-violet-400", icon: <CreditCard className="h-3.5 w-3.5" /> },
    "user.login": { label: "Login", color: "text-muted-foreground", icon: <LogIn className="h-3.5 w-3.5" /> },
    "admin.user_verified": { label: "User Verified", color: "text-green-500", icon: <CheckCircle2 className="h-3.5 w-3.5" /> },
    "admin.user_rejected": { label: "User Rejected", color: "text-destructive", icon: <ShieldAlert className="h-3.5 w-3.5" /> },
  };

  const flaggedCount = auditLogs?.filter(
    (l) => l.action === "transaction.flagged_velocity" || l.action === "transaction.flagged_large_amount",
  ).length ?? 0;

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Admin Control Center</h1>
          <p className="text-muted-foreground">Platform overview and compliance management.</p>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Users"
            icon={<Users className="h-4 w-4 text-primary" />}
            loading={loadingStats}
            value={stats?.totalUsers ?? 0}
            sub={`${stats?.verifiedUsers ?? 0} verified (${Math.round(((stats?.verifiedUsers ?? 0) / (stats?.totalUsers || 1)) * 100)}%)`}
            borderColor="border-primary/20"
          />
          <StatCard
            title="Tx Volume"
            icon={<Activity className="h-4 w-4 text-primary" />}
            loading={loadingStats}
            value={formatCurrency(stats?.totalTransactionVolume ?? 0)}
            borderColor="border-primary/20"
          />
          <StatCard
            title="Active Loans"
            icon={<FileText className="h-4 w-4 text-primary" />}
            loading={loadingStats}
            value={stats?.activeLoans ?? 0}
            borderColor="border-primary/20"
          />
          <StatCard
            title="Fraud Flags"
            icon={<ShieldAlert className="h-4 w-4 text-destructive" />}
            loading={loadingLogs}
            value={flaggedCount}
            sub={`${stats?.openTickets ?? 0} open tickets`}
            valueColor="text-destructive"
            borderColor="border-destructive/20"
          />
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-2 border-b border-border">
          <button
            onClick={() => setActiveTab("users")}
            className={`pb-3 px-1 text-sm font-medium transition-colors border-b-2 -mb-px ${activeTab === "users" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            <Users className="inline h-4 w-4 mr-1.5" />
            User Compliance & KYC
          </button>
          <button
            onClick={() => setActiveTab("audit")}
            className={`pb-3 px-1 text-sm font-medium transition-colors border-b-2 -mb-px flex items-center gap-1.5 ${activeTab === "audit" ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            <ClipboardList className="inline h-4 w-4" />
            Audit Log
            {flaggedCount > 0 && (
              <Badge variant="destructive" className="h-5 px-1.5 text-[10px]">{flaggedCount}</Badge>
            )}
          </button>
        </div>

        {/* Users Tab */}
        {activeTab === "users" && (
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardContent className="p-0">
              {loadingUsers ? (
                <div className="space-y-4 p-6">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : (
                <div className="rounded-md overflow-hidden">
                  <Table>
                    <TableHeader className="bg-accent/50">
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>KYC Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users?.map((u) => (
                        <TableRow key={u.id} className="hover:bg-accent/30">
                          <TableCell className="font-medium">
                            {u.firstName || u.lastName ? `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() : "No Name"}
                          </TableCell>
                          <TableCell className="text-muted-foreground">{u.email}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={u.role === "admin" ? "border-primary text-primary" : ""}>
                              {u.role}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="secondary"
                              className={`border-0 ${u.kycStatus === "verified" ? "bg-green-500/10 text-green-500" : u.kycStatus === "pending" ? "bg-yellow-500/10 text-yellow-500" : "bg-destructive/10 text-destructive"}`}
                            >
                              {u.kycStatus}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            {u.kycStatus === "pending" && (
                              <div className="flex justify-end gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 border-green-500/30 text-green-500 hover:bg-green-500/10 hover:text-green-500"
                                  onClick={() => handleVerify(u.id, "verified")}
                                  disabled={verifyUser.isPending}
                                >
                                  <ShieldCheck className="h-4 w-4 mr-1" /> Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                  onClick={() => handleVerify(u.id, "rejected")}
                                  disabled={verifyUser.isPending}
                                >
                                  Reject
                                </Button>
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Audit Log Tab */}
        {activeTab === "audit" && (
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-primary" />
                Security & Activity Log
                <span className="text-sm font-normal text-muted-foreground ml-1">Last 50 events</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {loadingLogs ? (
                <div className="space-y-3 p-6">
                  {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-10 w-full" />)}
                </div>
              ) : !auditLogs?.length ? (
                <div className="p-8 text-center text-muted-foreground">
                  <ClipboardList className="h-10 w-10 mx-auto mb-3 opacity-30" />
                  <p>No audit events recorded yet.</p>
                </div>
              ) : (
                <div className="rounded-md overflow-hidden">
                  <Table>
                    <TableHeader className="bg-accent/50">
                      <TableRow>
                        <TableHead>Event</TableHead>
                        <TableHead>Resource</TableHead>
                        <TableHead>Details</TableHead>
                        <TableHead>IP Address</TableHead>
                        <TableHead>Time</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLogs.map((log) => {
                        const meta = auditActionMeta[log.action];
                        const isFlagged =
                          log.action === "transaction.flagged_velocity" ||
                          log.action === "transaction.flagged_large_amount";
                        return (
                          <TableRow key={log.id} className={`hover:bg-accent/30 ${isFlagged ? "bg-yellow-500/5" : ""}`}>
                            <TableCell>
                              <div className={`flex items-center gap-2 font-medium ${meta?.color ?? "text-foreground"}`}>
                                {meta?.icon}
                                {meta?.label ?? log.action}
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground capitalize">
                              {log.resource}
                              {log.resourceId && (
                                <span className="font-mono text-[10px] ml-1 opacity-50">
                                  {log.resourceId.slice(0, 8)}
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-xs max-w-[200px] truncate">
                              {log.metadata
                                ? Object.entries(log.metadata as Record<string, unknown>)
                                    .filter(([k]) => !["reference"].includes(k))
                                    .map(([k, v]) => `${k}: ${v}`)
                                    .join(", ")
                                : "—"}
                            </TableCell>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {log.ipAddress ?? "—"}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-xs whitespace-nowrap">
                              {formatTime(log.createdAt)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </MainLayout>
  );
}

function StatCard({
  title,
  icon,
  loading,
  value,
  sub,
  valueColor,
  borderColor,
}: {
  title: string;
  icon: React.ReactNode;
  loading: boolean;
  value: string | number;
  sub?: string;
  valueColor?: string;
  borderColor: string;
}) {
  return (
    <Card className={`bg-card/50 backdrop-blur-sm ${borderColor}`}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <>
            <div className={`text-2xl font-bold ${valueColor ?? ""}`}>{value}</div>
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </>
        )}
      </CardContent>
    </Card>
  );
}
