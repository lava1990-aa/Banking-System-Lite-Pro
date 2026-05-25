import { useListCards, useUpdateCard, useCreateCard, getListCardsQueryKey } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Lock, Unlock, Eye, EyeOff, Plus, CreditCard as CreditCardIcon } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export function CardsPage() {
  const { data: cards, isLoading } = useListCards();
  const updateCard = useUpdateCard();
  const createCard = useCreateCard();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleFreeze = (cardId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'frozen' ? 'active' : 'frozen';
    updateCard.mutate({ id: cardId, data: { status: newStatus as any } }, {
      onSuccess: () => {
        toast({
          title: `Card ${newStatus === 'frozen' ? 'Frozen' : 'Unfrozen'}`,
          description: `Your card has been successfully ${newStatus}.`,
        });
        queryClient.invalidateQueries({ queryKey: getListCardsQueryKey() });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to update card status.",
          variant: "destructive",
        });
      }
    });
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Cards</h1>
            <p className="text-muted-foreground">Manage your virtual and physical cards.</p>
          </div>
          <Button className="bg-primary text-primary-foreground">
            <Plus className="mr-2 h-4 w-4" /> New Card
          </Button>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoading ? (
            <>
              <Skeleton className="h-[220px] rounded-2xl w-full" />
              <Skeleton className="h-[220px] rounded-2xl w-full" />
            </>
          ) : cards?.length === 0 ? (
            <Card className="col-span-full border-dashed bg-card/30">
              <CardContent className="flex flex-col items-center justify-center h-64 text-center">
                <CreditCardIcon className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No cards found</p>
                <p className="text-sm text-muted-foreground mb-4">Request your first virtual card to start spending securely.</p>
                <Button>Request Virtual Card</Button>
              </CardContent>
            </Card>
          ) : (
            cards?.map((card) => (
              <VirtualCard 
                key={card.id} 
                card={card} 
                onFreeze={() => handleFreeze(card.id, card.status)} 
                isFreezing={updateCard.isPending}
              />
            ))
          )}
        </div>
      </div>
    </MainLayout>
  );
}

function VirtualCard({ card, onFreeze, isFreezing }: any) {
  const [showDetails, setShowDetails] = useState(false);
  const isFrozen = card.status === 'frozen';

  const formatCardNumber = (number: string) => {
    if (!showDetails) return `•••• •••• •••• ${number.slice(-4)}`;
    return number.match(/.{1,4}/g)?.join(' ') || number;
  };

  return (
    <div className="flex flex-col gap-4">
      {/* The Physical Card Visual */}
      <div className={`relative h-[220px] rounded-2xl p-6 flex flex-col justify-between overflow-hidden transition-all duration-300 ${isFrozen ? 'grayscale opacity-75' : ''}`}
           style={{ 
             background: card.color ? `linear-gradient(135deg, ${card.color} 0%, rgba(15, 23, 41, 1) 100%)` : 'linear-gradient(135deg, hsl(var(--primary)) 0%, hsl(222, 47%, 11%) 100%)',
             boxShadow: '0 20px 40px -15px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.2), inset 0 -1px 0 rgba(0,0,0,0.5)',
             border: '1px solid rgba(255,255,255,0.1)'
           }}
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-black/20 rounded-full blur-2xl -ml-10 -mb-10 pointer-events-none"></div>
        
        <div className="flex justify-between items-start z-10">
          <div className="flex items-center gap-2">
            <span className="font-bold tracking-widest text-white/90">NOVA</span>
            <Badge variant="outline" className="bg-black/20 border-white/20 text-white/80 text-[10px]">
              {card.cardType}
            </Badge>
          </div>
          {isFrozen && (
            <Badge variant="destructive" className="bg-red-500/80 text-white border-0">
              Frozen
            </Badge>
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
              <div className="truncate max-w-[150px]">{card.cardholderName || 'NOVA MEMBER'}</div>
            </div>
            <div className="flex gap-6">
              <div>
                <div className="text-[10px] uppercase opacity-70 mb-1">Expires</div>
                <div>{card.expiryDate}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase opacity-70 mb-1">CVV</div>
                <div>{showDetails ? card.cvv : '•••'}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card Controls */}
      <Card className="bg-card/50 backdrop-blur-sm border-border/50">
        <CardContent className="p-4 flex gap-2">
          <Button 
            variant="outline" 
            className="flex-1 border-border/50 bg-background/50"
            onClick={onFreeze}
            disabled={isFreezing}
          >
            {isFrozen ? (
              <><Unlock className="mr-2 h-4 w-4 text-green-500" /> Unfreeze</>
            ) : (
              <><Lock className="mr-2 h-4 w-4 text-primary" /> Freeze</>
            )}
          </Button>
          <Button variant="outline" className="flex-1 border-border/50 bg-background/50">
            Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
