import { useListSavingsGoals, useCreateSavingsGoal, getListSavingsGoalsQueryKey } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Plus, Target, TrendingUp, Calendar } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

export function SavingsPage() {
  const { data: goals, isLoading } = useListSavingsGoals();
  const createGoal = useCreateSavingsGoal();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const form = useForm<z.infer<typeof goalSchema>>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      name: "",
      targetAmount: 0,
      deadline: "",
    },
  });

  const onSubmit = (values: z.infer<typeof goalSchema>) => {
    createGoal.mutate({
      data: {
        ...values,
        currency: "USD",
        deadline: values.deadline ? new Date(values.deadline).toISOString() : undefined,
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Goal Created",
          description: "Your new savings goal has been created.",
        });
        setIsDialogOpen(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListSavingsGoalsQueryKey() });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to create savings goal.",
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
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Savings Vaults</h1>
            <p className="text-muted-foreground">Automate and track your financial goals.</p>
          </div>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-primary text-primary-foreground">
                <Plus className="mr-2 h-4 w-4" /> New Vault
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-card border-border">
              <DialogHeader>
                <DialogTitle>Create Savings Vault</DialogTitle>
                <DialogDescription>
                  Set a new target and start automating your savings.
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Vault Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. New Car, Vacation..." className="bg-background/50 border-border/50" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="targetAmount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Amount ($)</FormLabel>
                        <FormControl>
                          <Input type="number" className="bg-background/50 border-border/50" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="deadline"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Target Date (Optional)</FormLabel>
                        <FormControl>
                          <Input type="date" className="bg-background/50 border-border/50" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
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
              <Skeleton className="h-[250px] w-full rounded-2xl" />
              <Skeleton className="h-[250px] w-full rounded-2xl" />
            </>
          ) : goals?.length === 0 ? (
            <Card className="col-span-full border-dashed bg-card/30">
              <CardContent className="flex flex-col items-center justify-center h-64 text-center">
                <Target className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No active goals</p>
                <p className="text-sm text-muted-foreground mb-4">Create your first savings vault to start building your wealth.</p>
                <Button variant="outline" onClick={() => setIsDialogOpen(true)}>Create Vault</Button>
              </CardContent>
            </Card>
          ) : (
            goals?.map((goal) => {
              const progress = Math.min((goal.currentAmount / goal.targetAmount) * 100, 100);
              const isCompleted = goal.status === 'completed' || progress >= 100;
              
              return (
                <Card key={goal.id} className="bg-card/50 backdrop-blur-sm border-border/50 flex flex-col hover:border-primary/50 transition-colors">
                  <CardHeader className="pb-4">
                    <div className="flex justify-between items-start">
                      <CardTitle className="text-lg font-semibold">{goal.name}</CardTitle>
                      {goal.iconEmoji && <span className="text-2xl">{goal.iconEmoji}</span>}
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 pb-2">
                    <div className="mb-4">
                      <div className="flex justify-between items-end mb-2">
                        <div className="text-2xl font-bold text-primary">
                          {formatCurrency(goal.currentAmount)}
                        </div>
                        <div className="text-sm text-muted-foreground font-medium">
                          of {formatCurrency(goal.targetAmount)}
                        </div>
                      </div>
                      <div className="relative pt-1">
                        <Progress value={progress} className="h-2 bg-secondary" indicatorColor={isCompleted ? "bg-green-500" : "bg-primary"} />
                      </div>
                      <p className="text-xs text-right mt-2 text-muted-foreground font-medium">{progress.toFixed(1)}%</p>
                    </div>

                    {goal.deadline && (
                      <div className="flex items-center text-xs text-muted-foreground mt-4">
                        <Calendar className="h-3 w-3 mr-1.5" />
                        Target: {new Date(goal.deadline).toLocaleDateString()}
                      </div>
                    )}
                  </CardContent>
                  <CardFooter className="pt-2">
                    <Button variant="secondary" className="w-full text-sm h-9 bg-accent hover:bg-primary hover:text-primary-foreground transition-colors">
                      <TrendingUp className="mr-2 h-3.5 w-3.5" /> Add Funds
                    </Button>
                  </CardFooter>
                </Card>
              );
            })
          )}
        </div>
      </div>
    </MainLayout>
  );
}
