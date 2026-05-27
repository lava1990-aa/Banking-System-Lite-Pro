import { useListTransactions, useListAccounts } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowDownRight, ArrowUpRight, Search, Filter, X, ChevronDown,
  ArrowRightLeft, Download, TrendingDown, TrendingUp, CreditCard, DollarSign
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

type FilterState = {
  type: string;
  status: string;
  category: string;
  dateFrom: string;
  dateTo: string;
};

const EMPTY_FILTERS: FilterState = { type: "all", status: "all", category: "all", dateFrom: "", dateTo: "" };

export function TransactionsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [selectedTx, setSelectedTx] = useState<any | null>(null);
  const { data: transactions, isLoading } = useListTransactions();
  const { data: accounts } = useListAccounts();

  const categories = useMemo(() => {
    const cats = new Set<string>();
    transactions?.forEach(t => { if (t.category) cats.add(t.category); });
    return Array.from(cats).sort();
  }, [transactions]);

  const activeFilterCount = [
    filters.type !== "all",
    filters.status !== "all",
    filters.category !== "all",
    !!filters.dateFrom,
    !!filters.dateTo,
  ].filter(Boolean).length;

  const filtered = useMemo(() => {
    return transactions?.filter(t => {
      if (searchTerm && !t.description.toLowerCase().includes(searchTerm.toLowerCase()) &&
          !t.category?.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      if (filters.type !== "all" && t.type !== filters.type) return false;
      if (filters.status !== "all" && t.status !== filters.status) return false;
      if (filters.category !== "all" && t.category !== filters.category) return false;
      if (filters.dateFrom && new Date(t.createdAt) < new Date(filters.dateFrom)) return false;
      if (filters.dateTo && new Date(t.createdAt) > new Date(filters.dateTo + "T23:59:59")) return false;
      return true;
    }) ?? [];
  }, [transactions, searchTerm, filters]);

  const formatCurrency = (amount: number, currency = "USD") =>
    new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);

  const getAccountLabel = (id: string | null | undefined) => {
    if (!id) return null;
    const acc = accounts?.find(a => a.id === id);
    return acc ? `${acc.accountType} ••••${acc.accountNumber.slice(-4)}` : null;
  };

  const exportCSV = () => {
    if (!filtered.length) return;
    const header = ["Date", "Description", "Type", "Category", "Amount", "Currency", "Status"];
    const rows = filtered.map(t => [
      new Date(t.createdAt).toLocaleDateString(),
      `"${t.description}"`,
      t.type,
      t.category ?? "",
      t.amount,
      t.currency,
      t.status,
    ]);
    const csv = [header, ...rows].map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transactions.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const txTypeIcon = (type: string) => {
    switch (type) {
      case "deposit": return <TrendingUp className="h-4 w-4" />;
      case "withdrawal": return <TrendingDown className="h-4 w-4" />;
      case "transfer": return <ArrowRightLeft className="h-4 w-4" />;
      case "payment": return <CreditCard className="h-4 w-4" />;
      default: return <DollarSign className="h-4 w-4" />;
    }
  };

  const isCredit = (t: any) => t.type === "deposit" || (t.type === "transfer" && t.toAccountId);

  const totalIn = useMemo(() => filtered.filter(t => isCredit(t)).reduce((s, t) => s + t.amount, 0), [filtered]);
  const totalOut = useMemo(() => filtered.filter(t => !isCredit(t)).reduce((s, t) => s + t.amount, 0), [filtered]);

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
          <p className="text-muted-foreground">View, filter, and export your complete transaction history.</p>
        </div>

        <div className="grid gap-4 grid-cols-3">
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Showing</p>
              <p className="text-2xl font-bold">{isLoading ? "—" : filtered.length}</p>
              <p className="text-xs text-muted-foreground">of {transactions?.length ?? 0} transactions</p>
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Money In</p>
              <p className="text-2xl font-bold text-primary">{isLoading ? "—" : formatCurrency(totalIn)}</p>
            </CardContent>
          </Card>
          <Card className="bg-card/50 backdrop-blur-sm border-border/50">
            <CardContent className="pt-4 pb-4">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Money Out</p>
              <p className="text-2xl font-bold text-destructive">{isLoading ? "—" : formatCurrency(totalOut)}</p>
            </CardContent>
          </Card>
        </div>

        <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader className="flex flex-col sm:flex-row gap-4 sm:items-center justify-between pb-4">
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

              <Popover open={filterOpen} onOpenChange={setFilterOpen}>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="icon" className={`relative border-border/50 bg-background/50 ${activeFilterCount > 0 ? "border-primary/70" : ""}`}>
                    <Filter className="h-4 w-4" />
                    {activeFilterCount > 0 && (
                      <span className="absolute -top-1.5 -right-1.5 bg-primary text-primary-foreground text-[10px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                        {activeFilterCount}
                      </span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 bg-card border-border/70 shadow-xl" align="end">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-sm">Filter Transactions</p>
                      <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground" onClick={() => setFilters(EMPTY_FILTERS)}>
                        Reset all
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Transaction Type</Label>
                      <Select value={filters.type} onValueChange={v => setFilters(f => ({ ...f, type: v }))}>
                        <SelectTrigger className="h-9 bg-background/50 border-border/50 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Types</SelectItem>
                          <SelectItem value="deposit">Deposit</SelectItem>
                          <SelectItem value="withdrawal">Withdrawal</SelectItem>
                          <SelectItem value="transfer">Transfer</SelectItem>
                          <SelectItem value="payment">Payment</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Status</Label>
                      <Select value={filters.status} onValueChange={v => setFilters(f => ({ ...f, status: v }))}>
                        <SelectTrigger className="h-9 bg-background/50 border-border/50 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Statuses</SelectItem>
                          <SelectItem value="completed">Completed</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                          <SelectItem value="failed">Failed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {categories.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">Category</Label>
                        <Select value={filters.category} onValueChange={v => setFilters(f => ({ ...f, category: v }))}>
                          <SelectTrigger className="h-9 bg-background/50 border-border/50 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Categories</SelectItem>
                            {categories.map(c => (
                              <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">From Date</Label>
                        <Input type="date" className="h-9 bg-background/50 border-border/50 text-sm" value={filters.dateFrom} onChange={e => setFilters(f => ({ ...f, dateFrom: e.target.value }))} />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-xs text-muted-foreground">To Date</Label>
                        <Input type="date" className="h-9 bg-background/50 border-border/50 text-sm" value={filters.dateTo} onChange={e => setFilters(f => ({ ...f, dateTo: e.target.value }))} />
                      </div>
                    </div>

                    <Button className="w-full h-9" onClick={() => setFilterOpen(false)}>
                      Apply Filters
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>

              <Button variant="outline" size="icon" className="border-border/50 bg-background/50" onClick={exportCSV} title="Export CSV">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>

          {activeFilterCount > 0 && (
            <div className="px-6 pb-3 flex flex-wrap gap-2">
              {filters.type !== "all" && (
                <Badge variant="secondary" className="gap-1 bg-primary/10 text-primary border border-primary/20 capitalize">
                  Type: {filters.type}
                  <button onClick={() => setFilters(f => ({ ...f, type: "all" }))}><X className="h-3 w-3" /></button>
                </Badge>
              )}
              {filters.status !== "all" && (
                <Badge variant="secondary" className="gap-1 bg-primary/10 text-primary border border-primary/20 capitalize">
                  Status: {filters.status}
                  <button onClick={() => setFilters(f => ({ ...f, status: "all" }))}><X className="h-3 w-3" /></button>
                </Badge>
              )}
              {filters.category !== "all" && (
                <Badge variant="secondary" className="gap-1 bg-primary/10 text-primary border border-primary/20 capitalize">
                  {filters.category}
                  <button onClick={() => setFilters(f => ({ ...f, category: "all" }))}><X className="h-3 w-3" /></button>
                </Badge>
              )}
              {filters.dateFrom && (
                <Badge variant="secondary" className="gap-1 bg-primary/10 text-primary border border-primary/20">
                  From {filters.dateFrom}
                  <button onClick={() => setFilters(f => ({ ...f, dateFrom: "" }))}><X className="h-3 w-3" /></button>
                </Badge>
              )}
              {filters.dateTo && (
                <Badge variant="secondary" className="gap-1 bg-primary/10 text-primary border border-primary/20">
                  To {filters.dateTo}
                  <button onClick={() => setFilters(f => ({ ...f, dateTo: "" }))}><X className="h-3 w-3" /></button>
                </Badge>
              )}
            </div>
          )}

          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <ArrowRightLeft className="mx-auto h-8 w-8 opacity-20 mb-3" />
                <p>No transactions match your filters.</p>
                <Button variant="link" className="text-primary mt-1" onClick={() => { setSearchTerm(""); setFilters(EMPTY_FILTERS); }}>
                  Clear all filters
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map((tx) => {
                  const credit = isCredit(tx);
                  return (
                    <div
                      key={tx.id}
                      onClick={() => setSelectedTx(tx)}
                      className="flex items-center justify-between p-4 rounded-xl border border-border/30 bg-background/30 hover:bg-accent/10 hover:border-primary/20 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center space-x-4">
                        <div className={`p-2.5 rounded-full ${credit ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'}`}>
                          {txTypeIcon(tx.type)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold">{tx.description}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <p className="text-xs text-muted-foreground">
                              {new Date(tx.createdAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                            </p>
                            {tx.category && (
                              <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border/50 bg-background/50 capitalize">
                                {tx.category}
                              </Badge>
                            )}
                            <span className="text-[10px] text-muted-foreground/60 capitalize hidden sm:inline">{tx.type}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex flex-col items-end">
                          <div className={`text-sm font-bold ${credit ? 'text-primary' : 'text-foreground'}`}>
                            {credit ? '+' : '-'}{formatCurrency(tx.amount, tx.currency)}
                          </div>
                          <Badge
                            variant="secondary"
                            className={`text-[10px] px-1.5 py-0 mt-1 capitalize
                              ${tx.status === 'completed' ? 'bg-green-500/10 text-green-500' :
                                tx.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500' :
                                'bg-destructive/10 text-destructive'}`}
                          >
                            {tx.status}
                          </Badge>
                        </div>
                        <ChevronDown className="h-4 w-4 text-muted-foreground/40 group-hover:text-muted-foreground -rotate-90 transition-colors" />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!selectedTx} onOpenChange={(open) => !open && setSelectedTx(null)}>
        {selectedTx && (
          <DialogContent className="sm:max-w-md bg-card border-border">
            <DialogHeader>
              <DialogTitle>Transaction Details</DialogTitle>
              <DialogDescription>Full details for this transaction</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className={`flex items-center gap-4 p-4 rounded-xl ${isCredit(selectedTx) ? 'bg-primary/10' : 'bg-destructive/10'}`}>
                <div className={`p-3 rounded-full ${isCredit(selectedTx) ? 'bg-primary/20 text-primary' : 'bg-destructive/20 text-destructive'}`}>
                  {txTypeIcon(selectedTx.type)}
                </div>
                <div>
                  <p className="font-semibold">{selectedTx.description}</p>
                  <p className={`text-2xl font-bold mt-0.5 ${isCredit(selectedTx) ? 'text-primary' : 'text-foreground'}`}>
                    {isCredit(selectedTx) ? '+' : '-'}{formatCurrency(selectedTx.amount, selectedTx.currency)}
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <span className="text-muted-foreground">Status</span>
                  <Badge className={`capitalize ${selectedTx.status === 'completed' ? 'bg-green-500/10 text-green-500 border-green-500/20' : selectedTx.status === 'pending' ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20' : 'bg-destructive/10 text-destructive'}`}>
                    {selectedTx.status}
                  </Badge>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <span className="text-muted-foreground">Type</span>
                  <span className="font-medium capitalize">{selectedTx.type}</span>
                </div>
                {selectedTx.category && (
                  <div className="flex justify-between items-center py-2 border-b border-border/30">
                    <span className="text-muted-foreground">Category</span>
                    <span className="font-medium capitalize">{selectedTx.category}</span>
                  </div>
                )}
                {selectedTx.fromAccountId && (
                  <div className="flex justify-between items-center py-2 border-b border-border/30">
                    <span className="text-muted-foreground">From Account</span>
                    <span className="font-medium font-mono text-xs">{getAccountLabel(selectedTx.fromAccountId) ?? selectedTx.fromAccountId.split('-')[0]}</span>
                  </div>
                )}
                {selectedTx.toAccountId && (
                  <div className="flex justify-between items-center py-2 border-b border-border/30">
                    <span className="text-muted-foreground">To Account</span>
                    <span className="font-medium font-mono text-xs">{getAccountLabel(selectedTx.toAccountId) ?? selectedTx.toAccountId.split('-')[0]}</span>
                  </div>
                )}
                <div className="flex justify-between items-center py-2 border-b border-border/30">
                  <span className="text-muted-foreground">Date & Time</span>
                  <span className="font-medium">{new Date(selectedTx.createdAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-muted-foreground">Reference ID</span>
                  <span className="font-mono text-xs text-muted-foreground">{selectedTx.id.split('-')[0].toUpperCase()}</span>
                </div>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </MainLayout>
  );
}
