import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { MainFeed } from "@/components/main-feed";
import { GroupsSidebar } from "@/components/groups-sidebar";
import { RightPanel } from "@/components/right-panel";

export default function Groups() {
  const params = useParams();
  const { user } = useAuth();
  const groupId = params.groupId;

  const { data: groups = [] } = useQuery<any[]>({
    queryKey: ["/api/groups"],
    retry: false,
  });

  const { data: group } = useQuery({
    queryKey: ["/api/groups", groupId],
    enabled: !!groupId,
    retry: false,
  });

  if (!user) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen flex flex-col" data-testid="page-groups">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h1 className="text-2xl font-bold text-primary">EditRaw</h1>
            <span className="text-sm text-muted-foreground">Connect. Create. Collaborate.</span>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-3">
              <div className="relative">
                <img 
                  src={(user as any).profileImageUrl || "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=40&h=40&fit=crop&crop=face"} 
                  alt="User Avatar" 
                  className="w-10 h-10 rounded-full"
                />
                <div className="online-indicator"></div>
              </div>
              <div className="hidden md:block">
                <p className="font-medium">{(user as any).firstName} {(user as any).lastName}</p>
                <p className="text-sm text-muted-foreground capitalize">{(user as any).role}</p>
              </div>
              <button 
                className="text-muted-foreground hover:text-foreground"
                onClick={() => window.location.href = "/api/logout"}
              >
                <i className="fas fa-chevron-down"></i>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <GroupsSidebar groups={groups} userRole={(user as any).role} activeGroupId={groupId} />
        <MainFeed userRole={(user as any).role} groupId={groupId} />
        <RightPanel userRole={(user as any).role} groupId={groupId} />
      </div>
    </div>
  );
}
