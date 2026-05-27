import {
  useGetDashboardSummary, useGetSpendingAnalytics, useGetRecentActivity, useListAccounts,
} from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowDownRight, ArrowUpRight, CreditCard, DollarSign, Wallet,
  Send, TrendingUp, ChevronRight, Eye, EyeOff, Copy, CheckCheck, Landmark,
} from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { useState } from "react";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

export function DashboardPage() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: analytics, isLoading: isLoadingAnalytics } = useGetSpendingAnalytics({ months: 6 });
  const { data: activity, isLoading: isLoadingActivity } = useGetRecentActivity();
  const { data: accounts, isLoading: isLoadingAccounts } = useListAccounts();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [balancesHidden, setBalancesHidden] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const formatCurrency = (amount: number, currency = "USD") =>
    new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);

  const formatHidden = () => "••••••";

  const copyAccountNumber = (id: string, number: string) => {
    navigator.clipboard.writeText(number).then(() => {
      setCopiedId(id);
      toast({ title: "Copied", description: "Account number copied to clipboard." });
      setTimeout(() => setCopiedId(null), 2000);
    });
  };

  return (
    <MainLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">Welcome back. Here's your financial overview.</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setBalancesHidden(h => !h)}
            className="text-muted-foreground hover:text-foreground"
          >
            {balancesHidden ? <Eye className="h-4 w-4 mr-1.5" /> : <EyeOff className="h-4 w-4 mr-1.5" />}
            {balancesHidden ? "Show" : "Hide"} balances
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Balance"
            value={balancesHidden ? null : summary?.totalBalance}
            hiddenValue={balancesHidden}
            isLoading={isLoadingSummary}
            icon={DollarSign}
            currency={summary?.currency}
            onClick={() => navigate("/accounts")}
          />
          <StatCard
            title="Monthly Income"
            value={balancesHidden ? null : summary?.monthlyIncome}
            hiddenValue={balancesHidden}
            isLoading={isLoadingSummary}
            icon={ArrowUpRight}
            trend="+2.5% from last month"
            trendUp={true}
            currency={summary?.currency}
          />
          <StatCard
            title="Monthly Expenses"
            value={balancesHidden ? null : summary?.monthlyExpenses}
            hiddenValue={balancesHidden}
            isLoading={isLoadingSummary}
            icon={ArrowDownRight}
            trend="-1.2% from last month"
            trendUp={false}
            currency={summary?.currency}
          />
          <StatCard
            title="Savings Rate"
            value={balancesHidden ? null : summary?.savingsRate}
            hiddenValue={balancesHidden}
            isPercentage
            isLoading={isLoadingSummary}
            icon={Wallet}
            onClick={() => navigate("/savings")}
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">My Accounts</h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground text-xs hover:text-foreground" onClick={() => navigate("/payments")}>
              Send Money <ChevronRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {isLoadingAccounts ? (
              <>
                <Skeleton className="h-36 w-full rounded-2xl" />
                <Skeleton className="h-36 w-full rounded-2xl" />
              </>
            ) : accounts?.map(acc => (
              <Card
                key={acc.id}
                className="bg-gradient-to-br from-card/80 to-card/40 backdrop-blur-sm border-border/50 hover:border-primary/40 transition-all duration-300 relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />
                <CardContent className="pt-5 pb-4 px-5">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium mb-0.5">
                        {acc.accountType} Account
                      </p>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-mono text-muted-foreground">
                          ••••{acc.accountNumber.slice(-4)}
                        </p>
                        <button
                          onClick={() => copyAccountNumber(acc.id, acc.accountNumber)}
                          className="text-muted-foreground/40 hover:text-muted-foreground transition-colors"
                        >
                          {copiedId === acc.id
                            ? <CheckCheck className="h-3 w-3 text-green-500" />
                            : <Copy className="h-3 w-3" />}
                        </button>
                      </div>
                    </div>
                    <div className="p-2 rounded-xl bg-primary/10">
                      <Landmark className="h-4 w-4 text-primary" />
                    </div>
                  </div>

                  <p className="text-2xl font-bold tracking-tight mb-1">
                    {balancesHidden ? formatHidden() : formatCurrency(acc.balance, acc.currency)}
                  </p>
                  <p className="text-xs text-muted-foreground mb-4">{acc.currency} • Available</p>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 h-8 text-xs"
                      onClick={() => navigate("/payments")}
                    >
                      <Send className="h-3 w-3 mr-1.5" /> Send
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 h-8 text-xs border-border/50"
                      onClick={() => navigate("/transactions")}
                    >
                      History
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4 bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="flex flex-row items-start justify-between pb-2">
              <div>
                <CardTitle>Cash Flow</CardTitle>
                <CardDescription>Income vs Expenses over the last 6 months</CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="text-xs text-muted-foreground -mt-1" onClick={() => navigate("/transactions")}>
                Details <ChevronRight className="h-3.5 w-3.5 ml-0.5" />
              </Button>
            </CardHeader>
            <CardContent className="pl-2">
              {isLoadingAnalytics ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analytics}>
                    <XAxis dataKey="month" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Bar dataKey="income" name="Income" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card className="col-span-3 bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader className="flex flex-row items-start justify-between pb-2">
              <div>
                <CardTitle>Recent Activity</CardTitle>
                <CardDescription>Your latest transactions</CardDescription>
              </div>
              <Button variant="ghost" size="sm" className="text-xs text-muted-foreground -mt-1" onClick={() => navigate("/transactions")}>
                View all <ChevronRight className="h-3.5 w-3.5 ml-0.5" />
              </Button>
            </CardHeader>
            <CardContent>
              {isLoadingActivity ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : !activity?.length ? (
                <div className="text-center py-8 text-muted-foreground text-sm">No recent activity.</div>
              ) : (
                <div className="space-y-4">
                  {activity.slice(0, 6).map((transaction) => {
                    const isCredit = transaction.type === "deposit" || (transaction.type === "transfer" && transaction.toAccountId);
                    return (
                      <div
                        key={transaction.id}
                        className="flex items-center justify-between hover:bg-accent/5 rounded-lg px-1 py-1 -mx-1 cursor-pointer transition-colors"
                        onClick={() => navigate("/transactions")}
                      >
                        <div className="flex items-center space-x-3">
                          <div className={`p-1.5 rounded-full ${isCredit ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                            {isCredit ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
                          </div>
                          <div>
                            <p className="text-xs font-medium leading-none truncate max-w-[140px]">{transaction.description}</p>
                            <p className="text-[10px] text-muted-foreground mt-1">
                              {new Date(transaction.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`text-xs font-semibold ${isCredit ? 'text-primary' : 'text-foreground'}`}>
                            {isCredit ? '+' : '-'}{formatCurrency(transaction.amount, transaction.currency)}
                          </p>
                          <Badge
                            variant="secondary"
                            className={`text-[9px] px-1 py-0 mt-0.5 capitalize
                              ${transaction.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                                transaction.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500' :
                                'bg-destructive/10 text-destructive'}`}
                          >
                            {transaction.status}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <QuickActionCard
            title="Send Money"
            description="Transfer to any account instantly"
            icon={Send}
            onClick={() => navigate("/payments")}
            accent="primary"
          />
          <QuickActionCard
            title="Savings Vaults"
            description="Track progress on your financial goals"
            icon={TrendingUp}
            onClick={() => navigate("/savings")}
            accent="green"
          />
          <QuickActionCard
            title="Credit & Loans"
            description="Manage repayments and apply for credit"
            icon={CreditCard}
            onClick={() => navigate("/loans")}
            accent="purple"
          />
        </div>
      </div>
    </MainLayout>
  );
}

function StatCard({
  title, value, hiddenValue, isLoading, icon: Icon, trend, trendUp,
  isPercentage = false, currency = "USD", onClick,
}: any) {
  const formattedValue = hiddenValue
    ? "••••••"
    : isPercentage
      ? `${value ?? 0}%`
      : value !== undefined && value !== null
        ? new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value)
        : "—";

  return (
    <Card
      className={`bg-card/50 backdrop-blur-sm border-border/50 ${onClick ? 'cursor-pointer hover:border-primary/40 transition-all' : ''}`}
      onClick={onClick}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-[100px]" />
        ) : (
          <>
            <div className="text-2xl font-bold">{formattedValue}</div>
            {trend && (
              <p className={`text-xs mt-1 ${trendUp ? 'text-primary' : 'text-destructive'}`}>{trend}</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function QuickActionCard({ title, description, icon: Icon, onClick, accent }: any) {
  const accentStyles: Record<string, string> = {
    primary: "from-primary/10 to-primary/5 border-primary/20 hover:border-primary/40",
    green: "from-green-500/10 to-green-500/5 border-green-500/20 hover:border-green-500/40",
    purple: "from-purple-500/10 to-purple-500/5 border-purple-500/20 hover:border-purple-500/40",
  };
  const iconStyles: Record<string, string> = {
    primary: "bg-primary/20 text-primary",
    green: "bg-green-500/20 text-green-500",
    purple: "bg-purple-500/20 text-purple-500",
  };

  return (
    <Card
      onClick={onClick}
      className={`bg-gradient-to-br ${accentStyles[accent]} backdrop-blur-sm cursor-pointer transition-all duration-200 hover:scale-[1.01]`}
    >
      <CardContent className="pt-5 pb-5 flex items-center gap-4">
        <div className={`p-3 rounded-xl ${iconStyles[accent]}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="font-semibold text-sm">{title}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
        </div>
        <ChevronRight className="h-4 w-4 text-muted-foreground ml-auto" />
      </CardContent>
    </Card>
  );
}
