import { useListNotifications, useMarkNotificationRead, useMarkAllNotificationsRead, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { MainLayout } from "@/components/layout/main-layout";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Bell, ShieldAlert, Zap, ArrowRightLeft, Info, CheckCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export function NotificationsPage() {
  const { data: notifications, isLoading } = useListNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const queryClient = useQueryClient();

  const handleMarkRead = (id: string) => {
    markRead.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
      }
    });
  };

  const handleMarkAllRead = () => {
    markAllRead.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
      }
    });
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'security': return <ShieldAlert className="h-5 w-5 text-destructive" />;
      case 'transaction': return <ArrowRightLeft className="h-5 w-5 text-primary" />;
      case 'promotion': return <Zap className="h-5 w-5 text-yellow-500" />;
      case 'alert': return <Bell className="h-5 w-5 text-orange-500" />;
      default: return <Info className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const hasUnread = notifications?.some(n => !n.isRead);

  return (
    <MainLayout>
      <div className="space-y-6 max-w-4xl mx-auto">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
            <p className="text-muted-foreground">Alerts and updates for your account.</p>
          </div>
          
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleMarkAllRead}
            disabled={!hasUnread || markAllRead.isPending}
            className="border-border/50"
          >
            <CheckCheck className="mr-2 h-4 w-4" /> Mark all as read
          </Button>
        </div>

        <div className="space-y-3">
          {isLoading ? (
            Array(5).fill(0).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)
          ) : notifications?.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border border-dashed border-border/50 rounded-xl bg-card/20">
              <Bell className="mx-auto h-8 w-8 opacity-20 mb-3" />
              <p>You're all caught up!</p>
            </div>
          ) : (
            notifications?.map((notification) => (
              <Card 
                key={notification.id} 
                className={`bg-card/50 backdrop-blur-sm border-border/50 transition-all ${
                  !notification.isRead ? 'border-l-4 border-l-primary shadow-sm' : 'opacity-70'
                }`}
                onClick={() => !notification.isRead && handleMarkRead(notification.id)}
              >
                <CardContent className="p-4 flex gap-4 items-start sm:items-center cursor-pointer">
                  <div className={`p-2 rounded-full flex-shrink-0 ${!notification.isRead ? 'bg-background shadow-sm' : 'bg-transparent'}`}>
                    {getIcon(notification.type)}
                  </div>
                  
                  <div className="flex-1 space-y-1">
                    <div className="flex justify-between items-start sm:items-center gap-2">
                      <p className={`text-sm font-semibold ${!notification.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {notification.title}
                      </p>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                        {new Date(notification.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {notification.message}
                    </p>
                  </div>
                  
                  {!notification.isRead && (
                    <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-1 sm:mt-0" />
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </MainLayout>
  );
}
