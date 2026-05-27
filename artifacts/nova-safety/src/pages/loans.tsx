import {
  useListLoans, useApplyForLoan, useListAccounts, useCreateTransaction,
  getListLoansQueryKey, getListAccountsQueryKey, getGetDashboardSummaryQueryKey, getListTransactionsQueryKey,
} from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Landmark, FileText, CheckCircle2, Clock, XCircle, AlertTriangle,
  CreditCard, Calendar, TrendingDown, Info,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const loanSchema = z.object({
  principalAmount: z.coerce.number().min(1000, "Minimum loan amount is $1,000").max(100000, "Maximum loan amount is $100,000"),
  termMonths: z.coerce.number().min(6, "Minimum term is 6 months").max(60, "Maximum term is 60 months"),
  purpose: z.string().min(5, "Please provide a brief purpose for the loan"),
});

const paymentSchema = z.object({
  fromAccountId: z.string().min(1, "Please select an account"),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
});

export function LoansPage() {
  const { data: loans, isLoading } = useListLoans();
  const { data: accounts } = useListAccounts();
  const applyForLoan = useApplyForLoan();
  const createTransaction = useCreateTransaction();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [paymentLoan, setPaymentLoan] = useState<any | null>(null);

  const applyForm = useForm<z.infer<typeof loanSchema>>({
    resolver: zodResolver(loanSchema),
    defaultValues: { principalAmount: 5000, termMonths: 24, purpose: "" },
  });

  const paymentForm = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { fromAccountId: "", amount: 0 },
  });

  const onApplySubmit = (values: z.infer<typeof loanSchema>) => {
    applyForLoan.mutate({ data: { ...values, currency: "USD" } }, {
      onSuccess: () => {
        toast({ title: "Application Submitted", description: "Your loan application is under review." });
        setIsApplyOpen(false);
        applyForm.reset();
        queryClient.invalidateQueries({ queryKey: getListLoansQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Submission Failed", description: err.message || "Could not submit application.", variant: "destructive" });
      }
    });
  };

  const onPaymentSubmit = (values: z.infer<typeof paymentSchema>) => {
    if (!paymentLoan) return;
    const account = accounts?.find(a => a.id === values.fromAccountId);
    if (account && account.balance < values.amount) {
      toast({ title: "Insufficient Funds", description: "Your selected account does not have enough balance.", variant: "destructive" });
      return;
    }

    createTransaction.mutate({
      data: {
        fromAccountId: values.fromAccountId,
        amount: values.amount,
        currency: "USD",
        recipientName: "Nova Safety Credit",
        recipientAccount: "LOAN",
        description: `Loan repayment — ${paymentLoan.purpose || "Personal Loan"}`,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Payment Processed", description: `${formatCurrency(values.amount)} payment submitted successfully.` });
        setPaymentLoan(null);
        paymentForm.reset();
        queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Payment Failed", description: err.message || "Could not process payment.", variant: "destructive" });
      }
    });
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'active': return { icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-500/10', label: 'Active' };
      case 'pending': return { icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10', label: 'Pending Review' };
      case 'approved': return { icon: CheckCircle2, color: 'text-primary', bg: 'bg-primary/10', label: 'Approved' };
      case 'rejected': return { icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10', label: 'Rejected' };
      case 'defaulted': return { icon: AlertTriangle, color: 'text-destructive', bg: 'bg-destructive/10', label: 'Defaulted' };
      case 'repaid': return { icon: CheckCircle2, color: 'text-muted-foreground', bg: 'bg-muted', label: 'Fully Repaid' };
      default: return { icon: FileText, color: 'text-foreground', bg: 'bg-accent', label: status };
    }
  };

  const getRepaymentProgress = (loan: any) => {
    const outstanding = loan.outstandingBalance ?? loan.principalAmount;
    const repaid = loan.principalAmount - outstanding;
    return Math.max(0, Math.min(100, (repaid / loan.principalAmount) * 100));
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Credit & Loans</h1>
            <p className="text-muted-foreground">Access capital with transparent, competitive rates.</p>
          </div>

          <Button
            className="bg-primary text-primary-foreground font-semibold shadow-[0_0_15px_rgba(59,130,246,0.5)]"
            onClick={() => setIsApplyOpen(true)}
          >
            Apply for Credit
          </Button>
        </div>

        <div className="grid gap-6">
          {isLoading ? (
            <>
              <Skeleton className="h-[220px] w-full rounded-2xl" />
              <Skeleton className="h-[220px] w-full rounded-2xl" />
            </>
          ) : loans?.length === 0 ? (
            <Card className="border-dashed bg-card/30">
              <CardContent className="flex flex-col items-center justify-center h-64 text-center">
                <Landmark className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No active loans</p>
                <p className="text-sm text-muted-foreground mb-4">Leverage our competitive rates to fund your next big move.</p>
                <Button variant="outline" onClick={() => setIsApplyOpen(true)}>Explore Options</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {loans?.map((loan) => {
                const status = getStatusConfig(loan.status);
                const StatusIcon = status.icon;
                const progress = getRepaymentProgress(loan);
                const outstanding = loan.outstandingBalance ?? loan.principalAmount;

                return (
                  <Card key={loan.id} className="bg-card/50 backdrop-blur-sm border-border/50 flex flex-col">
                    <CardHeader className="pb-3 border-b border-border/30">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-base mb-1">{loan.purpose || "Personal Loan"}</CardTitle>
                          <CardDescription className="font-mono text-xs">{loan.id.split('-')[0].toUpperCase()}</CardDescription>
                        </div>
                        <Badge
                          variant="secondary"
                          className={`${status.bg} ${status.color} capitalize px-2 py-0.5 border-0 text-xs whitespace-nowrap`}
                        >
                          <StatusIcon className="w-3 h-3 mr-1" /> {status.label}
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="pt-4 flex-1">
                      <div className="grid grid-cols-2 gap-y-4 mb-4">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Principal</p>
                          <p className="text-lg font-bold">{formatCurrency(loan.principalAmount)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Outstanding</p>
                          <p className="text-lg font-bold text-primary">{formatCurrency(outstanding)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Interest Rate</p>
                          <p className="text-sm font-medium">{loan.interestRate}% APR</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Monthly Payment</p>
                          <p className="text-sm font-medium">{loan.monthlyPayment ? formatCurrency(loan.monthlyPayment) : 'TBD'}</p>
                        </div>
                      </div>

                      {loan.status === 'active' && (
                        <div>
                          <div className="flex justify-between items-center text-xs text-muted-foreground mb-1.5">
                            <span>Repayment Progress</span>
                            <span>{progress.toFixed(1)}%</span>
                          </div>
                          <Progress value={progress} className="h-1.5 bg-secondary" indicatorColor="bg-primary" />
                        </div>
                      )}

                      {loan.status === 'pending' && (
                        <div className="flex items-start gap-2 p-3 rounded-lg bg-yellow-500/5 border border-yellow-500/20 mt-2">
                          <Info className="h-4 w-4 text-yellow-500 flex-shrink-0 mt-0.5" />
                          <p className="text-xs text-muted-foreground">Your application is under review. We'll notify you within 1-2 business days.</p>
                        </div>
                      )}
                    </CardContent>

                    {loan.status === 'active' && (
                      <CardFooter className="bg-accent/20 py-3 px-5 flex justify-between items-center rounded-b-xl border-t border-border/30">
                        {loan.nextPaymentDate && (
                          <div className="flex items-center gap-1.5 text-sm">
                            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="text-muted-foreground text-xs">Next:</span>
                            <span className="font-medium text-xs">{new Date(loan.nextPaymentDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
                          </div>
                        )}
                        <Button
                          size="sm"
                          className="h-8 ml-auto"
                          onClick={() => {
                            setPaymentLoan(loan);
                            paymentForm.reset({
                              fromAccountId: accounts?.[0]?.id ?? "",
                              amount: loan.monthlyPayment ?? 0,
                            });
                          }}
                        >
                          <TrendingDown className="h-3.5 w-3.5 mr-1.5" /> Make Payment
                        </Button>
                      </CardFooter>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Dialog open={isApplyOpen} onOpenChange={setIsApplyOpen}>
        <DialogContent className="sm:max-w-[425px] bg-card border-border">
          <DialogHeader>
            <DialogTitle>Loan Application</DialogTitle>
            <DialogDescription>Instant pre-approval check without affecting your credit score.</DialogDescription>
          </DialogHeader>
          <Form {...applyForm}>
            <form onSubmit={applyForm.handleSubmit(onApplySubmit)} className="space-y-4">
              <FormField control={applyForm.control} name="principalAmount" render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount Requested ($)</FormLabel>
                  <FormControl>
                    <Input type="number" className="bg-background/50 border-border/50 text-lg" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={applyForm.control} name="termMonths" render={({ field }) => (
                <FormItem>
                  <FormLabel>Term (Months)</FormLabel>
                  <FormControl>
                    <Input type="number" className="bg-background/50 border-border/50" {...field} />
                  </FormControl>
                  <p className="text-[10px] text-muted-foreground mt-1">Est. APR: 4.5% – 12.9% based on your profile</p>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={applyForm.control} name="purpose" render={({ field }) => (
                <FormItem>
                  <FormLabel>Purpose</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Home Renovation" className="bg-background/50 border-border/50" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <DialogFooter className="pt-2">
                <Button variant="outline" type="button" onClick={() => setIsApplyOpen(false)}>Cancel</Button>
                <Button type="submit" className="flex-1" disabled={applyForLoan.isPending}>
                  {applyForLoan.isPending ? "Submitting..." : "Submit Application"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!paymentLoan} onOpenChange={(open) => { if (!open) { setPaymentLoan(null); paymentForm.reset(); } }}>
        {paymentLoan && (
          <DialogContent className="sm:max-w-[400px] bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" />
                Make a Payment
              </DialogTitle>
              <DialogDescription>
                Loan: {paymentLoan.purpose || "Personal Loan"} — Outstanding: {formatCurrency(paymentLoan.outstandingBalance ?? paymentLoan.principalAmount)}
              </DialogDescription>
            </DialogHeader>
            <Form {...paymentForm}>
              <form onSubmit={paymentForm.handleSubmit(onPaymentSubmit)} className="space-y-4">
                <FormField control={paymentForm.control} name="fromAccountId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pay From</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="bg-background/50 border-border/50">
                          <SelectValue placeholder="Select account" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {accounts?.map(acc => (
                          <SelectItem key={acc.id} value={acc.id}>
                            {acc.accountType.charAt(0).toUpperCase() + acc.accountType.slice(1)} ••••{acc.accountNumber.slice(-4)} — ${acc.balance.toLocaleString()}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={paymentForm.control} name="amount" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment Amount ($)</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-muted-foreground">$</span>
                        <Input type="number" step="0.01" className="pl-7 bg-background/50 border-border/50 text-lg font-medium" {...field} />
                      </div>
                    </FormControl>
                    {paymentLoan.monthlyPayment && (
                      <p className="text-[10px] text-muted-foreground mt-1">Suggested monthly payment: {formatCurrency(paymentLoan.monthlyPayment)}</p>
                    )}
                    <FormMessage />
                  </FormItem>
                )} />
                <DialogFooter className="pt-2">
                  <Button variant="outline" type="button" onClick={() => { setPaymentLoan(null); paymentForm.reset(); }}>Cancel</Button>
                  <Button type="submit" className="flex-1" disabled={createTransaction.isPending}>
                    {createTransaction.isPending ? "Processing..." : "Confirm Payment"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        )}
      </Dialog>
    </MainLayout>
  );
}
