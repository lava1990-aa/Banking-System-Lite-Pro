import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Shield, Zap, Globe, Lock } from "lucide-react";

export function LandingPage() {
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/30 flex flex-col">
      <header className="fixed top-0 w-full z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={`${basePath}/logo.svg`} alt="Nova Safety" className="w-8 h-8" />
            <span className="font-bold text-xl tracking-tight">Nova Safety</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/sign-in">
              <Button variant="ghost" className="font-medium">Sign In</Button>
            </Link>
            <Link href="/sign-up">
              <Button className="font-medium bg-primary text-primary-foreground hover:bg-primary/90">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 pt-24 pb-16">
        {/* Hero Section */}
        <section className="container mx-auto px-6 pt-20 pb-32 text-center relative">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/20 via-background to-background"></div>
          
          <Badge className="mb-6 px-3 py-1 bg-primary/10 text-primary border-primary/20">
            The Future of Banking
          </Badge>
          
          <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight mb-8 max-w-4xl mx-auto leading-tight">
            Banking for the <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-primary">Financially Ambitious</span>
          </h1>
          
          <p className="text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
            Precise, powerful, and visually commanding. Experience digital banking that matches your energy and keeps your capital safe.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/sign-up">
              <Button size="lg" className="h-14 px-8 text-lg w-full sm:w-auto">Open Account</Button>
            </Link>
            <Link href="/sign-in">
              <Button size="lg" variant="outline" className="h-14 px-8 text-lg w-full sm:w-auto border-border">Sign In</Button>
            </Link>
          </div>
        </section>

        {/* Features Section */}
        <section className="container mx-auto px-6 py-24 border-t border-border">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Precision Engineering</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">Built on a foundation of absolute security and uncompromising performance.</p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              {
                title: "Military-Grade Security",
                description: "Your assets are protected by state-of-the-art encryption and biometric authentication.",
                icon: Shield,
              },
              {
                title: "Lightning Fast",
                description: "Execute transfers globally in milliseconds. No waiting, no artificial delays.",
                icon: Zap,
              },
              {
                title: "Global Reach",
                description: "Hold, exchange, and transfer multiple currencies with real-time interbank rates.",
                icon: Globe,
              },
              {
                title: "Absolute Control",
                description: "Granular controls over your cards, spending limits, and security preferences.",
                icon: Lock,
              },
            ].map((feature, i) => (
              <div key={i} className="bg-card p-6 rounded-2xl border border-border flex flex-col items-start text-left">
                <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary mb-6">
                  <feature.icon className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card py-12">
        <div className="container mx-auto px-6 text-center text-muted-foreground">
          <div className="flex items-center justify-center gap-2 mb-4">
            <img src={`${basePath}/logo.svg`} alt="Nova Safety" className="w-6 h-6 grayscale opacity-50" />
            <span className="font-semibold tracking-tight">Nova Safety</span>
          </div>
          <p>© {new Date().getFullYear()} Nova Safety Inc. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

// Inline badge for the landing page
function Badge({ className, children }: { className?: string, children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full text-xs font-semibold transition-colors ${className}`}>
      {children}
    </span>
  )
}
