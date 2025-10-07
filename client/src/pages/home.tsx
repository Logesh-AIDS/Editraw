import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Search, Users, Plus } from "lucide-react";
import type { PriceGroup } from "@shared/schema";
import { isAdmin } from "@/lib/adminUtils";
import { CreateGroupModal } from "@/components/create-group-modal";

export default function Home() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [createGroupModalOpen, setCreateGroupModalOpen] = useState(false);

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

  const { data: groups = [], isLoading: groupsLoading } = useQuery<PriceGroup[]>({
    queryKey: ["/api/groups"],
    retry: false,
  });

  useEffect(() => {
    if (groups.length === 0 && !groupsLoading) {
      initGroupsMutation.mutate();
    }
  }, [groups.length, groupsLoading]);

  useEffect(() => {
    const handleWebSocketMessage = (event: CustomEvent) => {
      const message = event.detail;
      if (message.type === "group_created" || message.type === "group_updated") {
        queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      }
    };

    window.addEventListener("websocket-message", handleWebSocketMessage as EventListener);
    return () => {
      window.removeEventListener("websocket-message", handleWebSocketMessage as EventListener);
    };
  }, []);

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

  const filteredGroups = groups.filter((group) =>
    group.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background" data-testid="page-home">
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search for groups or editors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12"
              data-testid="input-search"
            />
          </div>
        </div>

        {/* Groups Grid */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold" data-testid="heading-groups">
              Price Groups
            </h2>
            {isAdmin(user) && (
              <Button
                onClick={() => setCreateGroupModalOpen(true)}
                data-testid="button-create-group"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Group
              </Button>
            )}
          </div>

          {groupsLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <Card key={i}>
                  <CardContent className="p-6">
                    <div className="animate-pulse space-y-3">
                      <div className="h-12 w-12 bg-muted rounded-full"></div>
                      <div className="h-4 bg-muted rounded w-3/4"></div>
                      <div className="h-3 bg-muted rounded w-full"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filteredGroups.length === 0 ? (
            <Card>
              <CardContent className="p-12 text-center">
                <p className="text-muted-foreground" data-testid="text-no-groups">
                  No groups found
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" data-testid="grid-groups">
              {filteredGroups.map((group) => {
                const colorMap: Record<string, { bg: string; text: string }> = {
                  green: { bg: "bg-green-100 dark:bg-green-900/20", text: "text-green-600 dark:text-green-400" },
                  blue: { bg: "bg-blue-100 dark:bg-blue-900/20", text: "text-blue-600 dark:text-blue-400" },
                  purple: { bg: "bg-purple-100 dark:bg-purple-900/20", text: "text-purple-600 dark:text-purple-400" },
                  amber: { bg: "bg-amber-100 dark:bg-amber-900/20", text: "text-amber-600 dark:text-amber-400" },
                };
                const colors = colorMap[group.color] || { bg: "bg-gray-100 dark:bg-gray-900/20", text: "text-gray-600 dark:text-gray-400" };

                return (
                <Link key={group.id} href={`/groups/${group.id}`} data-testid={`link-group-${group.id}`}>
                  <Card
                    className="cursor-pointer hover:shadow-lg transition-shadow h-full"
                    data-testid={`card-group-${group.id}`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div
                          className={`w-12 h-12 rounded-full flex items-center justify-center ${colors.bg}`}
                        >
                          {group.logoUrl ? (
                            <img
                              src={group.logoUrl}
                              alt={group.name}
                              className="w-12 h-12 rounded-full object-cover"
                            />
                          ) : (
                            <Users className={`w-6 h-6 ${colors.text}`} />
                          )}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-1" data-testid={`text-group-name-${group.id}`}>
                            {group.name}
                          </h3>
                          <p className="text-sm text-muted-foreground mb-2" data-testid={`text-group-description-${group.id}`}>
                            {group.description}
                          </p>
                          <p className="text-xs text-primary font-medium" data-testid={`text-group-budget-${group.id}`}>
                            ${group.minBudget}
                            {group.maxBudget ? ` - $${group.maxBudget}` : "+"}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Group Modal */}
      <CreateGroupModal
        isOpen={createGroupModalOpen}
        onClose={() => setCreateGroupModalOpen(false)}
      />
    </div>
  );
}
