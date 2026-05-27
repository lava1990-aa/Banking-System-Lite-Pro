import { useGetMe, useUpdateProfile, getGetMeQueryKey } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Shield, User, Bell, Key } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

const profileSchema = z.object({
  firstName: z.string().min(2, "First name is required"),
  lastName: z.string().min(2, "Last name is required"),
  phone: z.string().optional(),
});

export function SettingsPage() {
  const { data: user, isLoading } = useGetMe();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    values: {
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      phone: user?.phone || "",
    },
  });

  const onSubmit = (values: z.infer<typeof profileSchema>) => {
    updateProfile.mutate({
      data: values
    }, {
      onSuccess: () => {
        toast({
          title: "Profile Updated",
          description: "Your settings have been saved successfully.",
        });
        queryClient.invalidateQueries({ queryKey: getGetMeQueryKey() });
      },
      onError: () => {
        toast({
          title: "Error",
          description: "Failed to update profile.",
          variant: "destructive",
        });
      }
    });
  };

  if (isLoading) {
    return (
      <MainLayout>
        <div className="space-y-6 max-w-4xl mx-auto">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-[400px] w-full" />
        </div>
      </MainLayout>
    );
  }

  const initials = user?.firstName && user?.lastName 
    ? `${user.firstName[0]}${user.lastName[0]}`
    : "NS";

  return (
    <MainLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">Manage your account preferences and security.</p>
        </div>

        <Tabs defaultValue="profile" className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-card/50 backdrop-blur border border-border/50 rounded-lg p-1">
            <TabsTrigger value="profile"><User className="w-4 h-4 mr-2 hidden sm:inline" /> Profile</TabsTrigger>
            <TabsTrigger value="security"><Shield className="w-4 h-4 mr-2 hidden sm:inline" /> Security</TabsTrigger>
            <TabsTrigger value="notifications"><Bell className="w-4 h-4 mr-2 hidden sm:inline" /> Alerts</TabsTrigger>
            <TabsTrigger value="kyc"><Key className="w-4 h-4 mr-2 hidden sm:inline" /> Verification</TabsTrigger>
          </TabsList>
          
          <TabsContent value="profile" className="mt-6">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>Update your profile details.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6 mb-8">
                  <Avatar className="h-20 w-20 border-2 border-primary/20">
                    <AvatarImage src={user?.avatarUrl || ""} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xl font-medium">{initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <Button variant="outline" size="sm" className="mb-2">Change Avatar</Button>
                    <p className="text-xs text-muted-foreground">JPG, GIF or PNG. Max size 2MB.</p>
                  </div>
                </div>

                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>First Name</FormLabel>
                            <FormControl>
                              <Input className="bg-background/50 border-border/50" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Last Name</FormLabel>
                            <FormControl>
                              <Input className="bg-background/50 border-border/50" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Email Address</Label>
                        <Input value={user?.email || ""} disabled className="bg-muted/50 border-border/50 text-muted-foreground" />
                        <p className="text-xs text-muted-foreground mt-1">Managed via Clerk Auth</p>
                      </div>
                      <FormField
                        control={form.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Phone Number</FormLabel>
                            <FormControl>
                              <Input type="tel" className="bg-background/50 border-border/50" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <Button type="submit" disabled={updateProfile.isPending}>
                      {updateProfile.isPending ? "Saving..." : "Save Changes"}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="mt-6">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader>
                <CardTitle>Security Settings</CardTitle>
                <CardDescription>Manage your account security and authentication methods.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between p-4 border border-border/50 rounded-lg bg-background/30">
                  <div className="space-y-0.5">
                    <Label className="text-base">Two-Factor Authentication (2FA)</Label>
                    <p className="text-sm text-muted-foreground">Add an extra layer of security to your account.</p>
                  </div>
                  <Switch disabled />
                </div>
                <div className="flex items-center justify-between p-4 border border-border/50 rounded-lg bg-background/30">
                  <div className="space-y-0.5">
                    <Label className="text-base">Biometric Login</Label>
                    <p className="text-sm text-muted-foreground">Use Face ID or Touch ID on supported devices.</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                <Button variant="outline" className="w-full sm:w-auto mt-4">Manage via Clerk Settings</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="mt-6">
             <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
                <CardDescription>Choose what alerts you want to receive.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wider">Email Alerts</h3>
                  <div className="flex items-center justify-between">
                    <Label>Large Transactions</Label>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label>Security Alerts</Label>
                    <Switch defaultChecked />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label>Marketing & Promotions</Label>
                    <Switch />
                  </div>
                </div>
                <Button>Save Preferences</Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="kyc" className="mt-6">
            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
              <CardHeader>
                <CardTitle>Identity Verification</CardTitle>
                <CardDescription>Your current KYC (Know Your Customer) status.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col items-center justify-center p-8 border border-border/50 rounded-lg bg-background/30 text-center">
                  <div className={`p-4 rounded-full mb-4 ${
                    user?.kycStatus === 'verified' ? 'bg-green-500/10 text-green-500' :
                    user?.kycStatus === 'pending' ? 'bg-yellow-500/10 text-yellow-500' :
                    'bg-destructive/10 text-destructive'
                  }`}>
                    <Shield className="w-8 h-8" />
                  </div>
                  <h3 className="text-xl font-bold capitalize mb-2">Status: {user?.kycStatus}</h3>
                  <p className="text-muted-foreground max-w-md">
                    {user?.kycStatus === 'verified' 
                      ? "Your identity is verified. Your account has no restrictions."
                      : user?.kycStatus === 'pending'
                      ? "Your documents are currently under review. Some features may be limited."
                      : "Please submit your identity documents to unlock all banking features."
                    }
                  </p>
                  {user?.kycStatus !== 'verified' && (
                    <Button className="mt-6">Submit Documents</Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </MainLayout>
  );
}
