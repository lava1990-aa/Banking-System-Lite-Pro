import { useListLoans, useApplyForLoan, getListLoansQueryKey } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Landmark, FileText, CheckCircle2, Clock, XCircle, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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

export function LoansPage() {
  const { data: loans, isLoading } = useListLoans();
  const applyForLoan = useApplyForLoan();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const form = useForm<z.infer<typeof loanSchema>>({
    resolver: zodResolver(loanSchema),
    defaultValues: {
      principalAmount: 5000,
      termMonths: 24,
      purpose: "",
    },
  });

  const onSubmit = (values: z.infer<typeof loanSchema>) => {
    applyForLoan.mutate({
      data: {
        ...values,
        currency: "USD",
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Application Submitted",
          description: "Your loan application is under review.",
        });
        setIsDialogOpen(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListLoansQueryKey() });
      },
      onError: (err: any) => {
        toast({
          title: "Submission Failed",
          description: err.message || "Could not submit application.",
          variant: "destructive",
        });
      }
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'active': return { icon: CheckCircle2, color: 'text-green-500', bg: 'bg-green-500/10' };
      case 'pending': return { icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10' };
      case 'approved': return { icon: CheckCircle2, color: 'text-primary', bg: 'bg-primary/10' };
      case 'rejected': return { icon: XCircle, color: 'text-destructive', bg: 'bg-destructive/10' };
      case 'defaulted': return { icon: AlertTriangle, color: 'text-destructive', bg: 'bg-destructive/10' };
      case 'repaid': return { icon: CheckCircle2, color: 'text-muted-foreground', bg: 'bg-muted' };
      default: return { icon: FileText, color: 'text-foreground', bg: 'bg-accent' };
    }
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Credit & Loans</h1>
            <p className="text-muted-foreground">Access capital with transparent, competitive rates.</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground font-semibold shadow-[0_0_15px_rgba(59,130,246,0.5)]">
                Apply for Credit
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-card border-border">
              <DialogHeader>
                <DialogTitle>Loan Application</DialogTitle>
                <DialogDescription>
                  Instant pre-approval check without affecting your credit score.
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="principalAmount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Amount Requested ($)</FormLabel>
                        <FormControl>
                          <Input type="number" className="bg-background/50 border-border/50 text-lg" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="termMonths"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Term (Months)</FormLabel>
                        <FormControl>
                          <Input type="number" className="bg-background/50 border-border/50" {...field} />
                        </FormControl>
                        <p className="text-[10px] text-muted-foreground mt-1">Est. APR: 4.5% - 12.9% based on profile</p>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="purpose"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Purpose</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Home Renovation" className="bg-background/50 border-border/50" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter className="pt-4">
                    <Button type="submit" className="w-full" disabled={applyForLoan.isPending}>
                      {applyForLoan.isPending ? "Submitting..." : "Submit Application"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-6">
          {isLoading ? (
            <Skeleton className="h-[200px] w-full rounded-2xl" />
          ) : loans?.length === 0 ? (
            <Card className="border-dashed bg-card/30">
              <CardContent className="flex flex-col items-center justify-center h-64 text-center">
                <Landmark className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No active loans</p>
                <p className="text-sm text-muted-foreground mb-4">Leverage our competitive rates to fund your next big move.</p>
                <Button variant="outline" onClick={() => setIsDialogOpen(true)}>Explore Options</Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {loans?.map((loan) => {
                const status = getStatusConfig(loan.status);
                const StatusIcon = status.icon;
                
                return (
                  <Card key={loan.id} className="bg-card/50 backdrop-blur-sm border-border/50">
                    <CardHeader className="pb-3 border-b border-border/30">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-lg mb-1">{loan.purpose || "Personal Loan"}</CardTitle>
                          <CardDescription className="font-mono text-xs">{loan.id.split('-')[0].toUpperCase()}</CardDescription>
                        </div>
                        <Badge variant="secondary" className={`${status.bg} ${status.color} capitalize px-2 py-0.5 border-0`}>
                          <StatusIcon className="w-3 h-3 mr-1" /> {loan.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-4">
                      <div className="grid grid-cols-2 gap-y-4">
                        <div>
                          <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Principal</p>
                          <p className="text-lg font-bold text-foreground">{formatCurrency(loan.principalAmount)}</p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider">Outstanding</p>
                          <p className="text-lg font-bold text-primary">{formatCurrency(loan.outstandingBalance || loan.principalAmount)}</p>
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
                    </CardContent>
                    {loan.status === 'active' && loan.nextPaymentDate && (
                      <CardFooter className="bg-accent/30 py-3 px-6 flex justify-between items-center rounded-b-xl border-t border-border/30">
                        <div className="text-sm">
                          <span className="text-muted-foreground mr-2">Next payment:</span>
                          <span className="font-medium">{new Date(loan.nextPaymentDate).toLocaleDateString()}</span>
                        </div>
                        <Button size="sm" variant="outline" className="h-8">Make Payment</Button>
                      </CardFooter>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
