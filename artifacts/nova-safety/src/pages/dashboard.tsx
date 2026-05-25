import { useGetDashboardSummary, useGetSpendingAnalytics, useGetRecentActivity, useListAccounts, useListCards } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowDownRight, ArrowUpRight, CreditCard, DollarSign, Wallet } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";

export function DashboardPage() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: analytics, isLoading: isLoadingAnalytics } = useGetSpendingAnalytics({ months: 6 });
  const { data: activity, isLoading: isLoadingActivity } = useGetRecentActivity();
  const { data: accounts, isLoading: isLoadingAccounts } = useListAccounts();

  const formatCurrency = (amount: number, currency = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(amount);
  };

  return (
    <MainLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back. Here's your financial overview.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Balance"
            value={summary?.totalBalance}
            isLoading={isLoadingSummary}
            icon={DollarSign}
            currency={summary?.currency}
          />
          <StatCard
            title="Monthly Income"
            value={summary?.monthlyIncome}
            isLoading={isLoadingSummary}
            icon={ArrowUpRight}
            trend="+2.5% from last month"
            trendUp={true}
            currency={summary?.currency}
          />
          <StatCard
            title="Monthly Expenses"
            value={summary?.monthlyExpenses}
            isLoading={isLoadingSummary}
            icon={ArrowDownRight}
            trend="-1.2% from last month"
            trendUp={false}
            currency={summary?.currency}
          />
          <StatCard
            title="Savings Rate"
            value={summary?.savingsRate}
            isPercentage
            isLoading={isLoadingSummary}
            icon={Wallet}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4 bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle>Cash Flow</CardTitle>
              <CardDescription>Income vs Expenses over the last 6 months</CardDescription>
            </CardHeader>
            <CardContent className="pl-2">
              {isLoadingAnalytics ? (
                <Skeleton className="h-[300px] w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={analytics}>
                    <XAxis
                      dataKey="month"
                      stroke="#888888"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis
                      stroke="#888888"
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `$${value}`}
                    />
                    <Tooltip 
                      cursor={{fill: 'rgba(255,255,255,0.05)'}}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                    />
                    <Bar dataKey="income" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
          
          <Card className="col-span-3 bg-card/50 backdrop-blur-sm border-border/50">
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <CardDescription>Your latest transactions</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingActivity ? (
                <div className="space-y-4">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : (
                <div className="space-y-6">
                  {activity?.slice(0, 5).map((transaction) => {
                    const isCredit = transaction.type === "deposit" || (transaction.type === "transfer" && transaction.toAccountId);
                    return (
                      <div key={transaction.id} className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className={`p-2 rounded-full ${isCredit ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                            {isCredit ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownRight className="h-4 w-4" />}
                          </div>
                          <div>
                            <p className="text-sm font-medium leading-none">{transaction.description}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {new Date(transaction.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <div className={`text-sm font-medium ${isCredit ? 'text-primary' : 'text-foreground'}`}>
                          {isCredit ? '+' : '-'}{formatCurrency(transaction.amount, transaction.currency)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </MainLayout>
  );
}

function StatCard({ 
  title, 
  value, 
  isLoading, 
  icon: Icon, 
  trend, 
  trendUp,
  isPercentage = false,
  currency = "USD"
}: any) {
  const formattedValue = isPercentage 
    ? `${value}%` 
    : value !== undefined 
      ? new Intl.NumberFormat("en-US", { style: "currency", currency }).format(value)
      : "";

  return (
    <Card className="bg-card/50 backdrop-blur-sm border-border/50">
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
              <p className={`text-xs mt-1 ${trendUp ? 'text-primary' : 'text-destructive'}`}>
                {trend}
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
