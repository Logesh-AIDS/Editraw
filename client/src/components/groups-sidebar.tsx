import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Link, useLocation } from "wouter";

interface GroupsSidebarProps {
  groups: any[];
  userRole: string;
  activeGroupId?: string;
}

export function GroupsSidebar({ groups, userRole, activeGroupId }: GroupsSidebarProps) {
  const [location] = useLocation();
  const { toast } = useToast();

  const joinGroupMutation = useMutation({
    mutationFn: async (groupId: string) => {
      await apiRequest("POST", `/api/groups/${groupId}/join`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      toast({
        title: "Joined Group",
        description: "Successfully joined the group!",
      });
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
      toast({
        title: "Error",
        description: "Failed to join group. Please try again.",
        variant: "destructive",
      });
    },
  });

  const getGroupIcon = (color: string) => {
    switch (color) {
      case 'green': return 'fas fa-dollar-sign';
      case 'blue': return 'fas fa-star';
      case 'purple': return 'fas fa-crown';
      case 'amber': return 'fas fa-building';
      default: return 'fas fa-circle';
    }
  };

  const getGroupColor = (color: string) => {
    switch (color) {
      case 'green': return 'bg-green-500';
      case 'blue': return 'bg-blue-500';
      case 'purple': return 'bg-purple-500';
      case 'amber': return 'bg-amber-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <aside className="w-80 bg-card border-r border-border flex flex-col" data-testid="sidebar-groups">
      <div className="p-4 border-b border-border">
        <h2 className="font-semibold text-lg mb-3" data-testid="heading-price-categories">
          Price Categories
        </h2>
        {userRole === "client" && (
          <Button className="w-full" data-testid="button-post-project">
            <i className="fas fa-plus mr-2"></i>Post New Project
          </Button>
        )}
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {groups.map((group) => {
          const isActive = activeGroupId === group.id || location === `/groups/${group.id}`;
          
          return (
            <Link 
              key={group.id} 
              href={`/groups/${group.id}`}
              className={`block p-3 border-b border-border hover:bg-muted/50 cursor-pointer transition-colors ${
                isActive ? 'bg-primary/10' : ''
              }`}
              data-testid={`group-item-${group.id}`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className={`w-12 h-12 ${getGroupColor(group.color)} rounded-full flex items-center justify-center text-white font-semibold`}>
                    <i className={getGroupIcon(group.color)}></i>
                  </div>
                  <div>
                    <h3 className="font-medium" data-testid="text-group-name">
                      {group.name}
                    </h3>
                    <p className="text-sm text-muted-foreground" data-testid="text-group-stats">
                      1.2k editors • 23 active projects
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end">
                  <span className="w-6 h-6 bg-primary text-primary-foreground rounded-full text-xs flex items-center justify-center" data-testid="badge-message-count">
                    8
                  </span>
                  <span className="text-xs text-muted-foreground mt-1" data-testid="text-last-message">
                    2m
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
      
      {/* Join Group Actions */}
      <div className="p-4 border-t border-border">
        <Button 
          variant="outline" 
          className="w-full"
          onClick={() => {
            // For demo purposes, join the first group
            if (groups.length > 0) {
              joinGroupMutation.mutate(groups[0].id);
            }
          }}
          disabled={joinGroupMutation.isPending}
          data-testid="button-join-group"
        >
          {joinGroupMutation.isPending ? "Joining..." : "Join More Groups"}
        </Button>
      </div>
    </aside>
  );
}
