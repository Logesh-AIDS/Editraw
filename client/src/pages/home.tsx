import { useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { GroupsSidebar } from "@/components/groups-sidebar";
import { MainFeed } from "@/components/main-feed";
import { RightPanel } from "@/components/right-panel";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function Home() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();

  // Initialize default groups
  const initGroupsMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/admin/init-groups");
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      console.error("Failed to initialize groups:", error);
    },
  });

  // Fetch price groups
  const { data: groups = [], isLoading: groupsLoading } = useQuery<any[]>({
    queryKey: ["/api/groups"],
    retry: false,
  });

  useEffect(() => {
    if (groups.length === 0 && !groupsLoading) {
      initGroupsMutation.mutate();
    }
  }, [groups.length, groupsLoading]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Authentication Required</h1>
          <Button onClick={() => window.location.href = "/api/login"}>
            Sign In
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" data-testid="page-home">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4" data-testid="header-main">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-primary" data-testid="text-logo">EditRaw</h1>
            <span className="text-sm text-muted-foreground">Connect. Create. Collaborate.</span>
          </div>
          
          <div className="flex items-center space-x-4">
            <button className="p-2 text-muted-foreground hover:text-foreground transition-colors relative" data-testid="button-notifications">
              <i className="fas fa-bell text-lg"></i>
              <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center">
                3
              </span>
            </button>
            
            <div className="flex items-center space-x-3">
              <div className="relative">
                <img 
                  src={(user as any).profileImageUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face"} 
                  alt="User Avatar" 
                  className="w-10 h-10 rounded-full"
                  data-testid="img-avatar"
                />
                <div className="online-indicator"></div>
              </div>
              <div className="hidden md:block">
                <p className="font-medium" data-testid="text-username">
                  {(user as any).firstName} {(user as any).lastName}
                </p>
                <p className="text-sm text-muted-foreground capitalize" data-testid="text-role">
                  {(user as any).role}
                </p>
              </div>
              <button 
                className="text-muted-foreground hover:text-foreground"
                onClick={() => window.location.href = "/api/logout"}
                data-testid="button-logout"
              >
                <i className="fas fa-chevron-down"></i>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <GroupsSidebar groups={groups} userRole={(user as any).role} />
        <MainFeed userRole={(user as any).role} />
        <RightPanel userRole={(user as any).role} />
      </div>
    </div>
  );
}
