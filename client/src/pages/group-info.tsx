import { useState, useEffect } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Edit2, UserX, Users, LogOut, Trash2 } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { PriceGroup, GroupMembership } from "@shared/schema";
import { isAdmin as checkIsAdmin } from "@/lib/adminUtils";

interface GroupMember {
  user: {
    id: string;
    role?: string;
    anonymousName?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    instagram?: string;
    profileImageUrl?: string;
  };
  membership: GroupMembership;
  clientProfile?: any;
  editorProfile?: any;
}

export default function GroupInfo() {
  const params = useParams();
  const { user } = useAuth();
  const groupId = params.groupId;
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [description, setDescription] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [groupName, setGroupName] = useState("");
  
  const isAdmin = checkIsAdmin(user);

  const { data: group, isLoading } = useQuery<PriceGroup>({
    queryKey: ["/api/groups", groupId],
    enabled: !!groupId,
    retry: false,
  });

  const { data: members = [] } = useQuery<GroupMember[]>({
    queryKey: ["/api/groups", groupId, "members"],
    enabled: !!groupId,
    retry: false,
  });

  const { data: memberships = [] } = useQuery<GroupMembership[]>({
    queryKey: ["/api/user/memberships"],
    enabled: !!user,
    retry: false,
  });

  const isMember = memberships.some(m => m.groupId === groupId);

  useEffect(() => {
    if (group) {
      setDescription(group.description || "");
      setGroupName(group.name || "");
    }
  }, [group]);

  useEffect(() => {
    const handleWebSocketMessage = (event: CustomEvent) => {
      const message = event.detail;
      if (message.groupId === groupId) {
        if (message.type === "member_joined" || message.type === "member_left" || message.type === "member_removed") {
          queryClient.invalidateQueries({ queryKey: ["/api/user/memberships"] });
          queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "members"] });
        }
      }
    };

    window.addEventListener("websocket-message", handleWebSocketMessage as EventListener);
    return () => {
      window.removeEventListener("websocket-message", handleWebSocketMessage as EventListener);
    };
  }, [groupId]);

  const updateDescriptionMutation = useMutation({
    mutationFn: async (newDescription: string) => {
      await apiRequest("PATCH", `/api/groups/${groupId}`, {
        description: newDescription,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId] });
      setIsEditingDescription(false);
      toast({
        title: "Success",
        description: "Group description updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update description",
        variant: "destructive",
      });
    },
  });

  const updateNameMutation = useMutation({
    mutationFn: async (newName: string) => {
      await apiRequest("PATCH", `/api/groups/${groupId}`, {
        name: newName,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
      setIsEditingName(false);
      toast({
        title: "Success",
        description: "Group name updated successfully",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update group name",
        variant: "destructive",
      });
    },
  });

  const handleSaveDescription = () => {
    updateDescriptionMutation.mutate(description);
  };

  const handleSaveName = () => {
    if (!groupName.trim()) {
      toast({
        title: "Error",
        description: "Group name cannot be empty",
        variant: "destructive",
      });
      return;
    }
    updateNameMutation.mutate(groupName);
  };

  const leaveGroupMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/groups/${groupId}/leave`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/memberships"] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "members"] });
      toast({
        title: "Success",
        description: "You have left the group",
      });
      setLocation("/");
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to leave group",
        variant: "destructive",
      });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: async (memberId: string) => {
      await apiRequest("DELETE", `/api/groups/${groupId}/members/${memberId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "members"] });
      toast({
        title: "Success",
        description: "Member removed from group",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to remove member",
        variant: "destructive",
      });
    },
  });

  if (isLoading || !group) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="page-group-info">
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Link href={`/groups/${groupId}`}>
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold" data-testid="heading-title">
            Group Info
          </h1>
        </div>

        {/* Group Details Card */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center gap-4">
              <Avatar className="w-20 h-20">
                {group.logoUrl ? (
                  <AvatarImage src={group.logoUrl} alt={group.name} />
                ) : (
                  <AvatarFallback>
                    <Users className="w-10 h-10" />
                  </AvatarFallback>
                )}
              </Avatar>
              <div className="flex-1">
                {isEditingName ? (
                  <div className="space-y-2">
                    <Input
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder="Enter group name..."
                      data-testid="input-group-name"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={handleSaveName}
                        disabled={updateNameMutation.isPending}
                        data-testid="button-save-name"
                      >
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setGroupName(group.name);
                          setIsEditingName(false);
                        }}
                        data-testid="button-cancel-name"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-2xl" data-testid="text-group-name">
                      {group.name}
                    </CardTitle>
                    {isAdmin && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsEditingName(true)}
                        data-testid="button-edit-name"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                )}
                <p className="text-muted-foreground" data-testid="text-group-budget">
                  ${group.minBudget}{group.maxBudget ? ` - $${group.maxBudget}` : "+"}
                </p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Description</h3>
                  {!isEditingDescription && isAdmin && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsEditingDescription(true)}
                      data-testid="button-edit-description"
                    >
                      <Edit2 className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  )}
                </div>
                {isEditingDescription ? (
                  <div className="space-y-2">
                    <Textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Enter group description..."
                      rows={4}
                      data-testid="textarea-description"
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={handleSaveDescription}
                        disabled={updateDescriptionMutation.isPending}
                        data-testid="button-save-description"
                      >
                        Save
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => {
                          setDescription(group.description || "");
                          setIsEditingDescription(false);
                        }}
                        data-testid="button-cancel-description"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted-foreground" data-testid="text-description">
                    {group.description || "No description available"}
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Members Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Members ({members.length})</CardTitle>
              {isMember && (
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => leaveGroupMutation.mutate()}
                  disabled={leaveGroupMutation.isPending}
                  data-testid="button-exit-group"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Exit Group
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {members.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-members">
                  No members in this group yet
                </p>
              ) : (
                members.map((member) => {
                  const isCurrentUser = member.user.id === (user as any)?.id;
                  const isClient = member.user.role === 'client';
                  const isEditor = member.user.role === 'editor';
                  
                  let displayName = 'Unknown';
                  let displayInfo = '';
                  
                  if (isAdmin) {
                    displayName = isClient 
                      ? member.user.anonymousName || 'Anonymous Client'
                      : `${member.user.firstName || ''} ${member.user.lastName || ''}`.trim() || member.user.anonymousName || 'User';
                    displayInfo = isClient
                      ? `Client • ${member.user.email || ''}`
                      : `Editor • ${member.user.email || ''}`;
                  } else if (isClient) {
                    displayName = member.user.anonymousName || 'Anonymous';
                    displayInfo = 'Client';
                  } else if (isEditor) {
                    displayName = `${member.user.firstName || ''} ${member.user.lastName || ''}`.trim() || 'Editor';
                    displayInfo = member.editorProfile?.title || 'Editor';
                  }

                  return (
                    <div 
                      key={member.user.id} 
                      className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                      data-testid={`member-${member.user.id}`}
                    >
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={member.user.profileImageUrl} />
                        <AvatarFallback>
                          {isClient ? '👤' : displayName.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium" data-testid={`text-member-name-${member.user.id}`}>
                          {displayName} {isCurrentUser && '(You)'}
                        </p>
                        <p className="text-sm text-muted-foreground" data-testid={`text-member-info-${member.user.id}`}>
                          {displayInfo}
                        </p>
                        {isAdmin && member.user.phone && (
                          <p className="text-xs text-muted-foreground" data-testid={`text-member-phone-${member.user.id}`}>
                            Phone: {member.user.phone}
                          </p>
                        )}
                        {isAdmin && member.user.instagram && (
                          <p className="text-xs text-muted-foreground" data-testid={`text-member-instagram-${member.user.id}`}>
                            Instagram: @{member.user.instagram}
                          </p>
                        )}
                      </div>
                      {isAdmin && !isCurrentUser && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeMemberMutation.mutate(member.user.id)}
                          disabled={removeMemberMutation.isPending}
                          data-testid={`button-remove-${member.user.id}`}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
