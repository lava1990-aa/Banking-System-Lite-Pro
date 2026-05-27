import {
  useListCards,
  useUpdateCard,
  useCreateCard,
  useDeleteCard,
  useListAccounts,
  getListCardsQueryKey,
} from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Lock, Unlock, Eye, EyeOff, Plus, CreditCard as CreditCardIcon, Trash2, Settings2, AlertTriangle } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

import type { Card as CardData } from "@workspace/api-client-react";

export function CardsPage() {
  const { data: cards, isLoading } = useListCards();
  const { data: accounts } = useListAccounts();
  const updateCard = useUpdateCard();
  const createCard = useCreateCard();
  const deleteCard = useDeleteCard();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [newCardOpen, setNewCardOpen] = useState(false);
  const [newCardType, setNewCardType] = useState<"virtual" | "physical">("virtual");
  const [newCardAccountId, setNewCardAccountId] = useState("");
  const [newCardColor, setNewCardColor] = useState("#1E40AF");

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getListCardsQueryKey() });

  const handleFreeze = (cardId: string, currentStatus: string) => {
    const newStatus = currentStatus === "frozen" ? "active" : "frozen";
    updateCard.mutate(
      { id: cardId, data: { status: newStatus as any } },
      {
        onSuccess: () => {
          toast({ title: `Card ${newStatus === "frozen" ? "Frozen" : "Unfrozen"}`, description: `Your card has been ${newStatus}.` });
          invalidate();
        },
        onError: () => toast({ title: "Error", description: "Failed to update card status.", variant: "destructive" }),
      },
    );
  };

  const handleCreate = () => {
    if (!newCardAccountId) {
      toast({ title: "Select an account", description: "Please choose an account to link to the card.", variant: "destructive" });
      return;
    }
    createCard.mutate(
      { data: { accountId: newCardAccountId, cardType: newCardType, color: newCardColor } },
      {
        onSuccess: () => {
          toast({ title: "Card Created", description: "Your new virtual card is ready to use." });
          setNewCardOpen(false);
          setNewCardAccountId("");
          invalidate();
        },
        onError: () => toast({ title: "Error", description: "Failed to create card.", variant: "destructive" }),
      },
    );
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Cards</h1>
            <p className="text-muted-foreground">Manage your virtual and physical cards.</p>
          </div>
          <Button className="bg-primary text-primary-foreground" onClick={() => setNewCardOpen(true)}>
            <Plus className="mr-2 h-4 w-4" /> New Card
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            <>
              <Skeleton className="h-[280px] rounded-2xl w-full" />
              <Skeleton className="h-[280px] rounded-2xl w-full" />
            </>
          ) : cards?.filter(c => c.status !== "cancelled").length === 0 ? (
            <Card className="col-span-full border-dashed bg-card/30">
              <CardContent className="flex flex-col items-center justify-center h-64 text-center">
                <CreditCardIcon className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No cards found</p>
                <p className="text-sm text-muted-foreground mb-4">Request your first virtual card to start spending securely.</p>
                <Button onClick={() => setNewCardOpen(true)}>Request Virtual Card</Button>
              </CardContent>
            </Card>
          ) : (
            cards?.filter(c => c.status !== "cancelled").map((card) => (
              <VirtualCard
                key={card.id}
                card={card}
                onFreeze={() => handleFreeze(card.id, card.status)}
                isFreezing={updateCard.isPending}
                onDelete={() => {
                  deleteCard.mutate(
                    { id: card.id },
                    {
                      onSuccess: () => {
                        toast({ title: "Card Terminated", description: "The card has been permanently cancelled." });
                        invalidate();
                      },
                      onError: () => toast({ title: "Error", description: "Failed to terminate card.", variant: "destructive" }),
                    },
                  );
                }}
                onSpendingLimit={(limit, period) => {
                  updateCard.mutate(
                    { id: card.id, data: { spendingLimit: limit, spendingLimitPeriod: period as any } },
                    {
                      onSuccess: () => {
                        toast({ title: "Spending Limit Set", description: `Limit of $${limit} per ${period} applied.` });
                        invalidate();
                      },
                      onError: () => toast({ title: "Error", description: "Failed to set spending limit.", variant: "destructive" }),
                    },
                  );
                }}
                isUpdating={updateCard.isPending || deleteCard.isPending}
              />
            ))
          )}
        </div>
      </div>

      {/* New Card Dialog */}
      <Dialog open={newCardOpen} onOpenChange={setNewCardOpen}>
        <DialogContent className="sm:max-w-[400px] bg-card border-border">
          <DialogHeader>
            <DialogTitle>Request New Card</DialogTitle>
            <DialogDescription>
              Generate a virtual or physical card linked to one of your accounts.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Card Type</Label>
              <Select value={newCardType} onValueChange={(v) => setNewCardType(v as any)}>
                <SelectTrigger className="bg-background border-border/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="virtual">Virtual Card</SelectItem>
                  <SelectItem value="physical">Physical Card</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Link to Account</Label>
              <Select value={newCardAccountId} onValueChange={setNewCardAccountId}>
                <SelectTrigger className="bg-background border-border/50">
                  <SelectValue placeholder="Select account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts?.map((acc) => (
                    <SelectItem key={acc.id} value={acc.id}>
                      {acc.accountType} — {acc.accountNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Card Color</Label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={newCardColor}
                  onChange={(e) => setNewCardColor(e.target.value)}
                  className="h-10 w-16 rounded cursor-pointer border border-border/50 bg-transparent p-1"
                />
                <span className="text-sm text-muted-foreground">{newCardColor}</span>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setNewCardOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createCard.isPending}>
              {createCard.isPending ? "Creating..." : "Create Card"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}

function VirtualCard({
  card,
  onFreeze,
  isFreezing,
  onDelete,
  onSpendingLimit,
  isUpdating,
}: {
  card: CardData;
  onFreeze: () => void;
  isFreezing: boolean;
  onDelete: () => void;
  onSpendingLimit: (limit: number, period: string) => void;
  isUpdating: boolean;
}) {
  const [showDetails, setShowDetails] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [limitOpen, setLimitOpen] = useState(false);
  const [limitAmount, setLimitAmount] = useState(card.spendingLimit?.toString() ?? "");
  const [limitPeriod, setLimitPeriod] = useState(card.spendingLimitPeriod ?? "monthly");

  const isFrozen = card.status === "frozen";

  const formatCardNumber = (number: string) => {
    if (!showDetails) return `•••• •••• •••• ${number.replace(/\s/g, "").slice(-4)}`;
    return number;
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Card Visual */}
      <div
        className={`relative h-[220px] rounded-2xl p-6 flex flex-col justify-between overflow-hidden transition-all duration-300 ${isFrozen ? "grayscale opacity-75" : ""}`}
        style={{
          background: card.color
            ? `linear-gradient(135deg, ${card.color} 0%, rgba(15, 23, 41, 1) 100%)`
            : "linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(222, 47%, 11%) 100%)",
          boxShadow: "0 20px 40px -15px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.2)",
          border: "1px solid rgba(255,255,255,0.1)",
        }}
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-black/20 rounded-full blur-2xl -ml-10 -mb-10 pointer-events-none" />

        <div className="flex justify-between items-start z-10">
          <div className="flex items-center gap-2">
            <span className="font-bold tracking-widest text-white/90">NOVA</span>
            <Badge variant="outline" className="bg-black/20 border-white/20 text-white/80 text-[10px]">
              {card.cardType}
            </Badge>
          </div>
          {isFrozen && (
            <Badge variant="destructive" className="bg-red-500/80 text-white border-0">Frozen</Badge>
          )}
        </div>

        <div className="space-y-4 z-10">
          <div className="flex items-center justify-between">
            <img src="https://upload.wikimedia.org/wikipedia/commons/4/41/Visa_Logo.png" alt="Visa" className="h-6 opacity-80 filter drop-shadow-md" />
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-full bg-black/20 text-white hover:bg-black/40 hover:text-white"
              onClick={() => setShowDetails(!showDetails)}
            >
              {showDetails ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </Button>
          </div>

          <div className="text-xl tracking-[0.2em] font-mono text-white/90 drop-shadow-md">
            {formatCardNumber(card.cardNumber)}
          </div>

          <div className="flex justify-between text-sm text-white/70 font-mono">
            <div>
              <div className="text-[10px] uppercase opacity-70 mb-1">Cardholder</div>
              <div className="truncate max-w-[150px]">{card.cardholderName || "NOVA MEMBER"}</div>
            </div>
            <div className="flex gap-6">
              <div>
                <div className="text-[10px] uppercase opacity-70 mb-1">Expires</div>
                <div>{card.expiryDate}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase opacity-70 mb-1">CVV</div>
                <div>{showDetails ? card.cvv : "•••"}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card Controls */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardContent className="p-4 space-y-2">
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1 border-border/50 bg-background/50"
              onClick={onFreeze}
              disabled={isFreezing || isUpdating}
            >
              {isFrozen ? (
                <><Unlock className="mr-2 h-4 w-4 text-green-500" /> Unfreeze</>
              ) : (
                <><Lock className="mr-2 h-4 w-4 text-primary" /> Freeze</>
              )}
            </Button>
            <Button
              variant="outline"
              className="flex-1 border-border/50 bg-background/50"
              onClick={() => setLimitOpen(true)}
            >
              <Settings2 className="mr-2 h-4 w-4 text-primary" /> Limits
            </Button>
          </div>
          {card.spendingLimit && (
            <p className="text-xs text-center text-muted-foreground">
              Spending limit: ${card.spendingLimit.toLocaleString()} / {card.spendingLimitPeriod}
            </p>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="w-full text-destructive hover:text-destructive hover:bg-destructive/10 border border-transparent hover:border-destructive/20"
            onClick={() => setDeleteOpen(true)}
            disabled={isUpdating}
          >
            <Trash2 className="mr-2 h-3.5 w-3.5" /> Terminate Card
          </Button>
        </CardContent>
      </Card>

      {/* Spending Limit Dialog */}
      <Dialog open={limitOpen} onOpenChange={setLimitOpen}>
        <DialogContent className="sm:max-w-[380px] bg-card border-border">
          <DialogHeader>
            <DialogTitle>Set Spending Limit</DialogTitle>
            <DialogDescription>
              Control how much can be spent with this card per time period.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Limit Amount (USD)</Label>
              <Input
                type="number"
                placeholder="e.g. 1000"
                value={limitAmount}
                onChange={(e) => setLimitAmount(e.target.value)}
                className="bg-background border-border/50"
              />
            </div>
            <div className="space-y-2">
              <Label>Period</Label>
              <Select value={limitPeriod} onValueChange={(v) => setLimitPeriod(v as "daily" | "weekly" | "monthly")}>
                <SelectTrigger className="bg-background border-border/50">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLimitOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                const val = parseFloat(limitAmount);
                if (!val || val <= 0) return;
                onSpendingLimit(val, limitPeriod);
                setLimitOpen(false);
              }}
              disabled={isUpdating}
            >
              Apply Limit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-[380px] bg-card border-border">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" /> Terminate Card
            </DialogTitle>
            <DialogDescription>
              This permanently cancels the card ending in{" "}
              <span className="font-mono font-semibold">{card.cardNumber.replace(/\s/g, "").slice(-4)}</span>.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Keep Card</Button>
            <Button
              variant="destructive"
              onClick={() => {
                onDelete();
                setDeleteOpen(false);
              }}
              disabled={isUpdating}
            >
              Terminate Permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
