import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  ArrowRightLeft, 
  CreditCard, 
  Send, 
  PiggyBank, 
  Landmark, 
  Bell, 
  LifeBuoy, 
  Settings, 
  ShieldAlert 
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGetMe } from "@workspace/api-client-react";

export function Sidebar() {
  const [location] = useLocation();
  const { data: user } = useGetMe();
  const isAdmin = user?.role === "admin";

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Transactions", href: "/transactions", icon: ArrowRightLeft },
    { name: "Cards", href: "/cards", icon: CreditCard },
    { name: "Payments", href: "/payments", icon: Send },
    { name: "Savings", href: "/savings", icon: PiggyBank },
    { name: "Loans", href: "/loans", icon: Landmark },
    { name: "Notifications", href: "/notifications", icon: Bell },
    { name: "Support", href: "/support", icon: LifeBuoy },
    { name: "Settings", href: "/settings", icon: Settings },
  ];

  if (isAdmin) {
    navigation.push({ name: "Admin", href: "/admin", icon: ShieldAlert });
  }

  return (
    <div className="flex h-full w-64 flex-col bg-card border-r border-border">
      <div className="flex h-16 shrink-0 items-center px-6">
        <Link href="/dashboard" className="flex items-center gap-2">
          <img src={import.meta.env.BASE_URL.replace(/\/$/, "") + "/logo.svg"} alt="Nova Safety" className="h-8 w-8" />
          <span className="font-bold text-xl tracking-tight text-foreground">Nova Safety</span>
        </Link>
      </div>
      <div className="flex flex-1 flex-col overflow-y-auto pt-4 px-3 pb-4 space-y-1">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                isActive 
                  ? "bg-primary/10 text-primary" 
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <item.icon className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground")} />
              {item.name}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
