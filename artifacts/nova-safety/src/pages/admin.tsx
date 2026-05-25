import { useGetAdminStats, useAdminListUsers, useAdminVerifyUser, getAdminListUsersQueryKey, getGetAdminStatsQueryKey, useGetMe } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ShieldCheck, ShieldAlert, Users, Activity, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Redirect } from "wouter";

export function AdminPage() {
  const { data: currentUser, isLoading: loadingMe } = useGetMe();
  const { data: stats, isLoading: loadingStats } = useGetAdminStats();
  const { data: users, isLoading: loadingUsers } = useAdminListUsers();
  const verifyUser = useAdminVerifyUser();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  if (loadingMe) return <MainLayout><Skeleton className="h-[500px] w-full" /></MainLayout>;
  
  if (currentUser?.role !== "admin") {
    return <Redirect to="/dashboard" />;
  }

  const handleVerify = (userId: string, status: "verified" | "rejected") => {
    verifyUser.mutate({
      data: {
        userId,
        kycStatus: status
      }
    }, {
      onSuccess: () => {
        toast({
          title: "User Updated",
          description: `User KYC status marked as ${status}.`,
        });
        queryClient.invalidateQueries({ queryKey: getAdminListUsersQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetAdminStatsQueryKey() });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to update user status.",
          variant: "destructive",
        });
      }
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">Admin Control Center</h1>
          <p className="text-muted-foreground">Platform overview and compliance management.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              {loadingStats ? <Skeleton className="h-8 w-20" /> : (
                <>
                  <div className="text-2xl font-bold">{stats?.totalUsers || 0}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats?.verifiedUsers || 0} verified ({Math.round(((stats?.verifiedUsers || 0) / (stats?.totalUsers || 1)) * 100)}%)
                  </p>
                </>
              )}
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tx Volume</CardTitle>
              <Activity className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              {loadingStats ? <Skeleton className="h-8 w-24" /> : (
                <div className="text-2xl font-bold">{formatCurrency(stats?.totalTransactionVolume || 0)}</div>
              )}
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-primary/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Loans</CardTitle>
              <FileText className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent>
              {loadingStats ? <Skeleton className="h-8 w-16" /> : (
                <div className="text-2xl font-bold">{stats?.activeLoans || 0}</div>
              )}
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-destructive/20">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-destructive">Action Required</CardTitle>
              <ShieldAlert className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              {loadingStats ? <Skeleton className="h-8 w-16" /> : (
                <div className="text-2xl font-bold text-destructive">{stats?.openTickets || 0} Tickets</div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>User Compliance & KYC</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingUsers ? (
              <div className="space-y-4">
                {[1,2,3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : (
              <div className="rounded-md border border-border/50 overflow-hidden">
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
                          {u.firstName || u.lastName ? `${u.firstName || ''} ${u.lastName || ''}` : 'No Name'}
                        </TableCell>
                        <TableCell className="text-muted-foreground">{u.email}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={u.role === 'admin' ? 'border-primary text-primary' : ''}>
                            {u.role}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={`
                            ${u.kycStatus === 'verified' ? 'bg-green-500/10 text-green-500' : 
                              u.kycStatus === 'pending' ? 'bg-yellow-500/10 text-yellow-500' : 
                              'bg-destructive/10 text-destructive'} border-0
                          `}>
                            {u.kycStatus}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {u.kycStatus === 'pending' && (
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
      </div>
    </MainLayout>
  );
}
