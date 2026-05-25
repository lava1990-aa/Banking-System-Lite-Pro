import { useListTransactions } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowDownRight, ArrowUpRight, Search, Filter } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";

export function TransactionsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const { data: transactions, isLoading } = useListTransactions();

  const formatCurrency = (amount: number, currency = "USD") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency,
    }).format(amount);
  };

  const filteredTransactions = transactions?.filter(t => 
    t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.category?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
          <p className="text-muted-foreground">View and filter your transaction history.</p>
        </div>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between">
            <CardTitle>History</CardTitle>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input 
                  type="search" 
                  placeholder="Search transactions..." 
                  className="pl-9 bg-background/50 border-border/50"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" size="icon" className="border-border/50 bg-background/50">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : filteredTransactions?.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                No transactions found.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTransactions?.map((transaction) => {
                  const isCredit = transaction.type === "deposit" || (transaction.type === "transfer" && transaction.toAccountId);
                  
                  return (
                    <div key={transaction.id} className="flex items-center justify-between p-4 rounded-xl border border-border/30 bg-background/30 hover:bg-accent/5 transition-colors">
                      <div className="flex items-center space-x-4">
                        <div className={`p-3 rounded-full ${isCredit ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                          {isCredit ? <ArrowUpRight className="h-5 w-5" /> : <ArrowDownRight className="h-5 w-5" />}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{transaction.description}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <p className="text-xs text-muted-foreground">
                              {new Date(transaction.createdAt).toLocaleDateString(undefined, {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                            {transaction.category && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border/50 bg-background/50">
                                {transaction.category}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <div className={`text-base font-bold ${isCredit ? 'text-primary' : 'text-foreground'}`}>
                          {isCredit ? '+' : '-'}{formatCurrency(transaction.amount, transaction.currency)}
                        </div>
                        <Badge 
                          variant="secondary" 
                          className={`text-[10px] px-1.5 py-0 mt-1 capitalize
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
    </MainLayout>
  );
}
