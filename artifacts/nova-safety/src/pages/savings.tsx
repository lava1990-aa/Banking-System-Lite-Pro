import {
  useListSavingsGoals, useCreateSavingsGoal, useUpdateSavingsGoal, useDeleteSavingsGoal,
  useListAccounts, useCreateTransaction,
  getListSavingsGoalsQueryKey, getListAccountsQueryKey, getGetDashboardSummaryQueryKey,
  getListTransactionsQueryKey,
} from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Plus, Target, TrendingUp, Calendar, Trash2, PiggyBank } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const goalSchema = z.object({
  name: z.string().min(2, "Name is required"),
  targetAmount: z.coerce.number().min(1, "Target amount must be greater than 0"),
  deadline: z.string().optional(),
});

const depositSchema = z.object({
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  fromAccountId: z.string().min(1, "Please select an account"),
});

export function SavingsPage() {
  const { data: goals, isLoading } = useListSavingsGoals();
  const { data: accounts } = useListAccounts();
  const createGoal = useCreateSavingsGoal();
  const updateGoal = useUpdateSavingsGoal();
  const deleteGoal = useDeleteSavingsGoal();
  const createTransaction = useCreateTransaction();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [depositGoal, setDepositGoal] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const createForm = useForm<z.infer<typeof goalSchema>>({
    resolver: zodResolver(goalSchema),
    defaultValues: { name: "", targetAmount: 0, deadline: "" },
  });

  const depositForm = useForm<z.infer<typeof depositSchema>>({
    resolver: zodResolver(depositSchema),
    defaultValues: { amount: 0, fromAccountId: "" },
  });

  const onCreateSubmit = (values: z.infer<typeof goalSchema>) => {
    createGoal.mutate({
      data: {
        ...values,
        currency: "USD",
        deadline: values.deadline ? new Date(values.deadline).toISOString() : undefined,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Vault Created", description: "Your new savings vault has been created." });
        setIsCreateOpen(false);
        createForm.reset();
        queryClient.invalidateQueries({ queryKey: getListSavingsGoalsQueryKey() });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to create savings vault.", variant: "destructive" });
      }
    });
  };

  const onDepositSubmit = (values: z.infer<typeof depositSchema>) => {
    if (!depositGoal) return;
    const account = accounts?.find(a => a.id === values.fromAccountId);
    if (account && account.balance < values.amount) {
      toast({ title: "Insufficient Funds", description: "Your account balance is too low.", variant: "destructive" });
      return;
    }

    createTransaction.mutate({
      data: {
        fromAccountId: values.fromAccountId,
        amount: values.amount,
        currency: "USD",
        recipientName: depositGoal.name,
        recipientAccount: "SAVINGS",
        description: `Deposit to ${depositGoal.name}`,
      }
    }, {
      onSuccess: () => {
        updateGoal.mutate({
          id: depositGoal.id,
          data: { currentAmount: depositGoal.currentAmount + values.amount }
        }, {
          onSuccess: () => {
            toast({ title: "Deposit Successful", description: `${formatCurrency(values.amount)} added to ${depositGoal.name}.` });
            setDepositGoal(null);
            depositForm.reset();
            queryClient.invalidateQueries({ queryKey: getListSavingsGoalsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
            queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
          }
        });
      },
      onError: (err: any) => {
        toast({ title: "Deposit Failed", description: err.message || "Could not process deposit.", variant: "destructive" });
      }
    });
  };

  const onDelete = (goal: any) => {
    deleteGoal.mutate({ id: goal.id }, {
      onSuccess: () => {
        toast({ title: "Vault Deleted", description: `${goal.name} has been removed.` });
        setDeleteTarget(null);
        queryClient.invalidateQueries({ queryKey: getListSavingsGoalsQueryKey() });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to delete vault.", variant: "destructive" });
      }
    });
  };

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Savings Vaults</h1>
            <p className="text-muted-foreground">Automate and track your financial goals.</p>
          </div>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground">
                <Plus className="mr-2 h-4 w-4" /> New Vault
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-card border-border">
              <DialogHeader>
                <DialogTitle>Create Savings Vault</DialogTitle>
                <DialogDescription>Set a new target and start building your wealth.</DialogDescription>
              </DialogHeader>
              <Form {...createForm}>
                <form onSubmit={createForm.handleSubmit(onCreateSubmit)} className="space-y-4">
                  <FormField control={createForm.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vault Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. New Car, Vacation..." className="bg-background/50 border-border/50" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={createForm.control} name="targetAmount" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Amount ($)</FormLabel>
                      <FormControl>
                        <Input type="number" className="bg-background/50 border-border/50" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={createForm.control} name="deadline" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Date (Optional)</FormLabel>
                      <FormControl>
                        <Input type="date" className="bg-background/50 border-border/50" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <DialogFooter className="pt-4">
                    <Button type="submit" disabled={createGoal.isPending}>
                      {createGoal.isPending ? "Creating..." : "Create Vault"}
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            <>
              <Skeleton className="h-[280px] w-full rounded-2xl" />
              <Skeleton className="h-[280px] w-full rounded-2xl" />
              <Skeleton className="h-[280px] w-full rounded-2xl" />
            </>
          ) : goals?.length === 0 ? (
            <Card className="col-span-full border-dashed bg-card/30">
              <CardContent className="flex flex-col items-center justify-center h-64 text-center">
                <Target className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No active vaults</p>
                <p className="text-sm text-muted-foreground mb-4">Create your first savings vault to start building your wealth.</p>
                <Button variant="outline" onClick={() => setIsCreateOpen(true)}>Create Vault</Button>
              </CardContent>
            </Card>
          ) : (
            goals?.map((goal) => {
              const progress = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
              const isCompleted = goal.status === 'completed' || progress >= 100;
              const remaining = Math.max(goal.targetAmount - goal.currentAmount, 0);

              return (
                <Card key={goal.id} className="bg-card/50 backdrop-blur-sm border-border/50 flex flex-col hover:border-primary/40 transition-all duration-300">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="text-base font-semibold">{goal.name}</h3>
                        {isCompleted && (
                          <span className="text-xs text-green-500 font-medium">Goal Reached!</span>
                        )}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground/40 hover:text-destructive hover:bg-destructive/10 -mt-1"
                        onClick={() => setDeleteTarget(goal)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 pb-3">
                    <div className="mb-4">
                      <div className="flex justify-between items-end mb-2">
                        <div className="text-2xl font-bold text-primary">
                          {formatCurrency(goal.currentAmount)}
                        </div>
                        <div className="text-sm text-muted-foreground font-medium">
                          of {formatCurrency(goal.targetAmount)}
                        </div>
                      </div>
                      <Progress
                        value={progress}
                        className="h-2 bg-secondary"
                        indicatorColor={isCompleted ? "bg-green-500" : "bg-primary"}
                      />
                      <div className="flex justify-between items-center mt-2">
                        <p className="text-xs text-muted-foreground">{progress.toFixed(1)}% saved</p>
                        {!isCompleted && (
                          <p className="text-xs text-muted-foreground">{formatCurrency(remaining)} to go</p>
                        )}
                      </div>
                    </div>

                    {goal.deadline && (
                      <div className="flex items-center text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3 mr-1.5" />
                        Target: {new Date(goal.deadline).toLocaleDateString()}
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="pt-2">
                    <Button
                      variant="secondary"
                      className="w-full text-sm h-9 bg-accent hover:bg-primary hover:text-primary-foreground transition-colors"
                      onClick={() => {
                        setDepositGoal(goal);
                        depositForm.reset({ amount: 0, fromAccountId: accounts?.[0]?.id ?? "" });
                      }}
                      disabled={isCompleted}
                    >
                      <TrendingUp className="mr-2 h-3.5 w-3.5" /> Add Funds
                    </Button>
                  </CardFooter>
                </Card>
              );
            })
          )}
        </div>
      </div>

      <Dialog open={!!depositGoal} onOpenChange={(open) => { if (!open) { setDepositGoal(null); depositForm.reset(); } }}>
        {depositGoal && (
          <DialogContent className="sm:max-w-[380px] bg-card border-border">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <PiggyBank className="h-5 w-5 text-primary" />
                Add Funds to {depositGoal.name}
              </DialogTitle>
              <DialogDescription>
                Current balance: {formatCurrency(depositGoal.currentAmount)} / {formatCurrency(depositGoal.targetAmount)}
              </DialogDescription>
            </DialogHeader>
            <Form {...depositForm}>
              <form onSubmit={depositForm.handleSubmit(onDepositSubmit)} className="space-y-4">
                <FormField control={depositForm.control} name="fromAccountId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>From Account</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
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
                <FormField control={depositForm.control} name="amount" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount ($)</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <span className="absolute left-3 top-2.5 text-muted-foreground">$</span>
                        <Input type="number" step="0.01" className="pl-7 bg-background/50 border-border/50 text-lg font-medium" {...field} />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <DialogFooter className="pt-2">
                  <Button variant="outline" type="button" onClick={() => { setDepositGoal(null); depositForm.reset(); }}>Cancel</Button>
                  <Button type="submit" disabled={createTransaction.isPending || updateGoal.isPending}>
                    {createTransaction.isPending || updateGoal.isPending ? "Processing..." : "Deposit"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        )}
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        {deleteTarget && (
          <DialogContent className="sm:max-w-[360px] bg-card border-border">
            <DialogHeader>
              <DialogTitle>Delete Vault</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete "{deleteTarget.name}"? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button
                variant="destructive"
                className="flex-1"
                disabled={deleteGoal.isPending}
                onClick={() => onDelete(deleteTarget)}
              >
                {deleteGoal.isPending ? "Deleting..." : "Delete Vault"}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </MainLayout>
  );
}
