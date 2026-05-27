import {
  useListAccounts, useListBeneficiaries, useCreateTransaction, useCreateBeneficiary, useDeleteBeneficiary,
  useListTransactions,
  getListTransactionsQueryKey, getListBeneficiariesQueryKey, getListAccountsQueryKey, getGetDashboardSummaryQueryKey,
} from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import {
  Send, Users, History, ArrowRight, UserPlus, Trash2, Clock, CheckCircle2,
  XCircle, Building2, Hash, Mail, Phone,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { useState, useRef } from "react";
import { Badge } from "@/components/ui/badge";

const transferSchema = z.object({
  fromAccountId: z.string().min(1, "Please select an account"),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  recipientName: z.string().min(2, "Recipient name is required"),
  recipientAccount: z.string().min(5, "Account number is required"),
  description: z.string().optional(),
});

const beneficiarySchema = z.object({
  name: z.string().min(2, "Name is required"),
  accountNumber: z.string().min(5, "Account number is required"),
  bankName: z.string().optional(),
  iban: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().optional(),
});

export function PaymentsPage() {
  const { data: accounts, isLoading: loadingAccounts } = useListAccounts();
  const { data: beneficiaries, isLoading: loadingBeneficiaries } = useListBeneficiaries();
  const { data: allTransactions } = useListTransactions();
  const createTransaction = useCreateTransaction();
  const createBeneficiary = useCreateBeneficiary();
  const deleteBeneficiary = useDeleteBeneficiary();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [addBeneficiaryOpen, setAddBeneficiaryOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const tabsRef = useRef<HTMLButtonElement | null>(null);
  const [activeTab, setActiveTab] = useState("transfer");

  const form = useForm<z.infer<typeof transferSchema>>({
    resolver: zodResolver(transferSchema),
    defaultValues: { fromAccountId: "", amount: 0, recipientName: "", recipientAccount: "", description: "" },
  });

  const beneficiaryForm = useForm<z.infer<typeof beneficiarySchema>>({
    resolver: zodResolver(beneficiarySchema),
    defaultValues: { name: "", accountNumber: "", bankName: "", iban: "", email: "", phone: "" },
  });

  const onTransferSubmit = (values: z.infer<typeof transferSchema>) => {
    createTransaction.mutate({ data: { ...values, currency: "USD", description: values.description || "" } }, {
      onSuccess: () => {
        toast({ title: "Transfer Initiated", description: `Successfully initiated transfer of $${values.amount} to ${values.recipientName}.` });
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListAccountsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      },
      onError: (err: any) => {
        toast({ title: "Transfer Failed", description: err.message || "An error occurred during transfer.", variant: "destructive" });
      }
    });
  };

  const onAddBeneficiary = (values: z.infer<typeof beneficiarySchema>) => {
    createBeneficiary.mutate({
      data: {
        ...values,
        currency: "USD",
        email: values.email || undefined,
        bankName: values.bankName || undefined,
        iban: values.iban || undefined,
        phone: values.phone || undefined,
      }
    }, {
      onSuccess: () => {
        toast({ title: "Contact Saved", description: `${values.name} has been added to your contacts.` });
        setAddBeneficiaryOpen(false);
        beneficiaryForm.reset();
        queryClient.invalidateQueries({ queryKey: getListBeneficiariesQueryKey() });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to save contact.", variant: "destructive" });
      }
    });
  };

  const onDeleteBeneficiary = (id: string, name: string) => {
    deleteBeneficiary.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Contact Removed", description: `${name} has been removed from your contacts.` });
        setDeleteTarget(null);
        queryClient.invalidateQueries({ queryKey: getListBeneficiariesQueryKey() });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to remove contact.", variant: "destructive" });
      }
    });
  };

  const quickFillBeneficiary = (b: any) => {
    form.setValue("recipientName", b.name);
    form.setValue("recipientAccount", b.accountNumber);
    setActiveTab("transfer");
    toast({ title: "Contact Selected", description: `${b.name} filled into transfer form.` });
  };

  const pendingTransactions = allTransactions?.filter(t => t.status === "pending") ?? [];
  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);

  return (
    <MainLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Payments & Transfers</h1>
          <p className="text-muted-foreground">Send money globally with precision and speed.</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3 bg-card/50 backdrop-blur border border-border/50">
            <TabsTrigger value="transfer"><Send className="w-4 h-4 mr-2" /> Transfer</TabsTrigger>
            <TabsTrigger value="beneficiaries">
              <Users className="w-4 h-4 mr-2" /> Contacts
              {beneficiaries && beneficiaries.length > 0 && (
                <span className="ml-1.5 bg-primary/20 text-primary text-[10px] rounded-full px-1.5 py-0 font-medium">
                  {beneficiaries.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="scheduled">
              <History className="w-4 h-4 mr-2" /> Pending
              {pendingTransactions.length > 0 && (
                <span className="ml-1.5 bg-yellow-500/20 text-yellow-500 text-[10px] rounded-full px-1.5 py-0 font-medium">
                  {pendingTransactions.length}
                </span>
              )}
            </TabsTrigger>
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
                      <form onSubmit={form.handleSubmit(onTransferSubmit)} className="space-y-5">
                        <FormField control={form.control} name="fromAccountId" render={({ field }) => (
                          <FormItem>
                            <FormLabel>From Account</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger className="bg-background/50 border-border/50">
                                  <SelectValue placeholder="Select an account" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {accounts?.map((acc) => (
                                  <SelectItem key={acc.id} value={acc.id}>
                                    {acc.accountType.charAt(0).toUpperCase() + acc.accountType.slice(1)} •••• {acc.accountNumber.slice(-4)} — ${acc.balance.toLocaleString()}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )} />

                        <div className="grid grid-cols-2 gap-4">
                          <FormField control={form.control} name="recipientName" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Recipient Name</FormLabel>
                              <FormControl>
                                <Input placeholder="John Doe" className="bg-background/50 border-border/50" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <FormField control={form.control} name="recipientAccount" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Account / IBAN</FormLabel>
                              <FormControl>
                                <Input placeholder="US00..." className="bg-background/50 border-border/50" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                        </div>

                        <FormField control={form.control} name="amount" render={({ field }) => (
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
                        )} />

                        <FormField control={form.control} name="description" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Reference / Note</FormLabel>
                            <FormControl>
                              <Input placeholder="Payment for services" className="bg-background/50 border-border/50" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />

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
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Quick Select</CardTitle>
                    <CardDescription className="text-xs">Click a contact to fill the form</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {loadingBeneficiaries ? (
                      <div className="space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}</div>
                    ) : !beneficiaries?.length ? (
                      <div className="text-sm text-muted-foreground text-center py-4">
                        No saved contacts.
                        <button onClick={() => setActiveTab("beneficiaries")} className="block mx-auto mt-1 text-primary hover:underline text-xs">Add one</button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {beneficiaries.slice(0, 5).map(b => (
                          <div
                            key={b.id}
                            onClick={() => quickFillBeneficiary(b)}
                            className="flex items-center gap-3 p-3 rounded-lg border border-border/30 bg-background/30 hover:bg-primary/10 hover:border-primary/30 cursor-pointer transition-all"
                          >
                            <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs flex-shrink-0">
                              {b.name.charAt(0)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{b.name}</p>
                              <p className="text-xs text-muted-foreground">••• {b.accountNumber.slice(-4)}</p>
                            </div>
                          </div>
                        ))}
                        {beneficiaries.length > 5 && (
                          <button onClick={() => setActiveTab("beneficiaries")} className="text-xs text-primary hover:underline w-full text-center pt-1">
                            View all {beneficiaries.length} contacts
                          </button>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="beneficiaries" className="mt-6">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Saved Contacts</CardTitle>
                  <CardDescription>Manage your beneficiaries and quick-send recipients</CardDescription>
                </div>
                <Button onClick={() => setAddBeneficiaryOpen(true)} size="sm">
                  <UserPlus className="h-4 w-4 mr-2" /> Add Contact
                </Button>
              </CardHeader>
              <CardContent>
                {loadingBeneficiaries ? (
                  <div className="space-y-3">{[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20 w-full" />)}</div>
                ) : !beneficiaries?.length ? (
                  <div className="text-center py-16 text-muted-foreground">
                    <Users className="mx-auto h-10 w-10 opacity-20 mb-3" />
                    <p className="font-medium">No contacts yet</p>
                    <p className="text-sm mt-1">Save a recipient to send money faster next time.</p>
                    <Button variant="outline" className="mt-4" onClick={() => setAddBeneficiaryOpen(true)}>
                      <UserPlus className="h-4 w-4 mr-2" /> Add Your First Contact
                    </Button>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {beneficiaries.map(b => (
                      <div key={b.id} className="flex items-start gap-4 p-4 rounded-xl border border-border/30 bg-background/30 hover:border-border/60 transition-all group">
                        <div className="w-10 h-10 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold flex-shrink-0">
                          {b.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className="font-semibold text-sm">{b.name}</p>
                          {b.bankName && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Building2 className="h-3 w-3" /> {b.bankName}
                            </div>
                          )}
                          <div className="flex items-center gap-1 text-xs text-muted-foreground font-mono">
                            <Hash className="h-3 w-3" /> ••••{b.accountNumber.slice(-4)}
                          </div>
                          {b.email && (
                            <div className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Mail className="h-3 w-3" /> {b.email}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button size="sm" variant="outline" className="h-7 text-xs px-2.5" onClick={() => quickFillBeneficiary(b)}>
                            <Send className="h-3 w-3 mr-1" /> Send
                          </Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs px-2.5 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => setDeleteTarget(b)}>
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="scheduled" className="mt-6">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader>
                <CardTitle>Pending Transactions</CardTitle>
                <CardDescription>Transactions awaiting processing or confirmation</CardDescription>
              </CardHeader>
              <CardContent>
                {!allTransactions ? (
                  <div className="space-y-3">{[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>
                ) : pendingTransactions.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground">
                    <CheckCircle2 className="mx-auto h-10 w-10 opacity-20 mb-3" />
                    <p className="font-medium">All clear</p>
                    <p className="text-sm mt-1">No pending transactions at the moment.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingTransactions.map(tx => (
                      <div key={tx.id} className="flex items-center justify-between p-4 rounded-xl border border-yellow-500/20 bg-yellow-500/5">
                        <div className="flex items-center gap-4">
                          <div className="p-2 rounded-full bg-yellow-500/10 text-yellow-500">
                            <Clock className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold">{tx.description}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <p className="text-xs text-muted-foreground">
                                {new Date(tx.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                              </p>
                              {tx.category && (
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-border/50 capitalize">
                                  {tx.category}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="text-sm font-bold">
                              {tx.type === "deposit" ? "+" : "-"}{formatCurrency(tx.amount)}
                            </p>
                            <Badge className="text-[10px] mt-1 bg-yellow-500/10 text-yellow-500 border-yellow-500/20">
                              Pending
                            </Badge>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={addBeneficiaryOpen} onOpenChange={setAddBeneficiaryOpen}>
        <DialogContent className="sm:max-w-[460px] bg-card border-border">
          <DialogHeader>
            <DialogTitle>Add New Contact</DialogTitle>
            <DialogDescription>Save a recipient for faster transfers in the future.</DialogDescription>
          </DialogHeader>
          <Form {...beneficiaryForm}>
            <form onSubmit={beneficiaryForm.handleSubmit(onAddBeneficiary)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField control={beneficiaryForm.control} name="name" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Jane Smith" className="bg-background/50 border-border/50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={beneficiaryForm.control} name="accountNumber" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Account Number</FormLabel>
                    <FormControl>
                      <Input placeholder="123456789" className="bg-background/50 border-border/50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={beneficiaryForm.control} name="bankName" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Bank Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Chase, BOA..." className="bg-background/50 border-border/50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={beneficiaryForm.control} name="iban" render={({ field }) => (
                  <FormItem className="col-span-2">
                    <FormLabel>IBAN (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="GB00 XXXX ..." className="bg-background/50 border-border/50 font-mono" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={beneficiaryForm.control} name="email" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email (Optional)</FormLabel>
                    <FormControl>
                      <Input type="email" placeholder="jane@example.com" className="bg-background/50 border-border/50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={beneficiaryForm.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="+1 555 000 0000" className="bg-background/50 border-border/50" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <DialogFooter className="pt-2">
                <Button variant="outline" type="button" onClick={() => { setAddBeneficiaryOpen(false); beneficiaryForm.reset(); }}>Cancel</Button>
                <Button type="submit" disabled={createBeneficiary.isPending}>
                  {createBeneficiary.isPending ? "Saving..." : "Save Contact"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        {deleteTarget && (
          <DialogContent className="sm:max-w-[360px] bg-card border-border">
            <DialogHeader>
              <DialogTitle>Remove Contact</DialogTitle>
              <DialogDescription>Remove {deleteTarget.name} from your saved contacts?</DialogDescription>
            </DialogHeader>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button
                variant="destructive"
                className="flex-1"
                disabled={deleteBeneficiary.isPending}
                onClick={() => onDeleteBeneficiary(deleteTarget.id, deleteTarget.name)}
              >
                {deleteBeneficiary.isPending ? "Removing..." : "Remove"}
              </Button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </MainLayout>
  );
}
