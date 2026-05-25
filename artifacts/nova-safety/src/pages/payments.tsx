import { useListAccounts, useListBeneficiaries, useCreateTransaction, getListTransactionsQueryKey, useGetDashboardSummary } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Send, Users, History, ArrowRight } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const transferSchema = z.object({
  fromAccountId: z.string().min(1, "Please select an account"),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  recipientName: z.string().min(2, "Recipient name is required"),
  recipientAccount: z.string().min(5, "Account number is required"),
  description: z.string().optional(),
});

export function PaymentsPage() {
  const { data: accounts, isLoading: loadingAccounts } = useListAccounts();
  const { data: beneficiaries, isLoading: loadingBeneficiaries } = useListBeneficiaries();
  const createTransaction = useCreateTransaction();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof transferSchema>>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      fromAccountId: "",
      amount: 0,
      recipientName: "",
      recipientAccount: "",
      description: "",
    },
  });

  const onSubmit = (values: z.infer<typeof transferSchema>) => {
    createTransaction.mutate({
      data: {
        ...values,
        currency: "USD",
      }
    }, {
      onSuccess: () => {
        toast({
          title: "Transfer Initiated",
          description: `Successfully initiated transfer of $${values.amount} to ${values.recipientName}`,
        });
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
      },
      onError: (err: any) => {
        toast({
          title: "Transfer Failed",
          description: err.message || "An error occurred during transfer",
          variant: "destructive",
        });
      }
    });
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payments & Transfers</h1>
          <p className="text-muted-foreground">Send money globally with precision and speed.</p>
        </div>

        <Tabs defaultValue="transfer" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3 bg-card/50 backdrop-blur border border-border/50">
            <TabsTrigger value="transfer"><Send className="w-4 h-4 mr-2" /> Transfer</TabsTrigger>
            <TabsTrigger value="beneficiaries"><Users className="w-4 h-4 mr-2" /> Contacts</TabsTrigger>
            <TabsTrigger value="scheduled"><History className="w-4 h-4 mr-2" /> Scheduled</TabsTrigger>
          </TabsList>
          
          <TabsContent value="transfer" className="mt-6">
            <div className="grid lg:grid-cols-5 gap-6">
              <div className="lg:col-span-3">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50 shadow-lg">
                  <CardHeader>
                    <CardTitle>Send Money</CardTitle>
                    <CardDescription>Instant transfer to any bank account</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                        <FormField
                          control={form.control}
                          name="fromAccountId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>From Account</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger className="bg-background/50 border-border/50">
                                    <SelectValue placeholder="Select an account" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  {accounts?.map((acc) => (
                                    <SelectItem key={acc.id} value={acc.id}>
                                      {acc.accountType.charAt(0).toUpperCase() + acc.accountType.slice(1)} •••• {acc.accountNumber.slice(-4)} - ${acc.balance}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={form.control}
                            name="recipientName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Recipient Name</FormLabel>
                                <FormControl>
                                  <Input placeholder="John Doe" className="bg-background/50 border-border/50" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name="recipientAccount"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Account Number / IBAN</FormLabel>
                                <FormControl>
                                  <Input placeholder="US00..." className="bg-background/50 border-border/50" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>

                        <FormField
                          control={form.control}
                          name="amount"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Amount (USD)</FormLabel>
                              <FormControl>
                                <div className="relative">
                                  <span className="absolute left-3 top-2.5 text-muted-foreground">$</span>
                                  <Input type="number" step="0.01" className="pl-7 bg-background/50 border-border/50 text-lg font-medium" {...field} />
                                </div>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Reference / Note</FormLabel>
                              <FormControl>
                                <Input placeholder="Payment for services" className="bg-background/50 border-border/50" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <Button type="submit" className="w-full font-bold" disabled={createTransaction.isPending}>
                          {createTransaction.isPending ? "Processing..." : (
                            <>Confirm Transfer <ArrowRight className="ml-2 w-4 h-4" /></>
                          )}
                        </Button>
                      </form>
                    </Form>
                  </CardContent>
                </Card>
              </div>
              
              <div className="lg:col-span-2 space-y-6">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                  <CardHeader>
                    <CardTitle>Recent Contacts</CardTitle>
                    <CardDescription>Quick select a beneficiary</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {loadingBeneficiaries ? (
                      <div className="space-y-3">
                        {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                      </div>
                    ) : beneficiaries?.length === 0 ? (
                      <div className="text-sm text-muted-foreground text-center py-4">No saved contacts yet.</div>
                    ) : (
                      <div className="space-y-3">
                        {beneficiaries?.slice(0, 5).map(b => (
                          <div key={b.id} className="flex items-center justify-between p-3 rounded-lg border border-border/30 bg-background/30 hover:bg-accent cursor-pointer transition-colors"
                            onClick={() => {
                              form.setValue("recipientName", b.name);
                              form.setValue("recipientAccount", b.accountNumber);
                            }}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">
                                {b.name.charAt(0)}
                              </div>
                              <div>
                                <p className="text-sm font-medium leading-none">{b.name}</p>
                                <p className="text-xs text-muted-foreground mt-1">••• {b.accountNumber.slice(-4)}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
          
          <TabsContent value="beneficiaries" className="mt-6">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardContent className="pt-6">
                <p className="text-muted-foreground">Manage your saved contacts and beneficiaries here.</p>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="scheduled" className="mt-6">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardContent className="pt-6">
                <p className="text-muted-foreground">View and manage your upcoming scheduled payments.</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
