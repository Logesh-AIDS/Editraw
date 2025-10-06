import { useState, useEffect } from "react";
import { useParams, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Edit2, UserPlus, Users } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { PriceGroup } from "@shared/schema";

export default function GroupInfo() {
  const params = useParams();
  const { user } = useAuth();
  const groupId = params.groupId;
  const { toast } = useToast();
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [description, setDescription] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [groupName, setGroupName] = useState("");
  
  const isAdmin = (user as any)?.role === 'admin';

  const { data: group, isLoading } = useQuery<PriceGroup>({
    queryKey: ["/api/groups", groupId],
    enabled: !!groupId,
    retry: false,
  });

  useEffect(() => {
    if (group) {
      setDescription(group.description || "");
      setGroupName(group.name || "");
    }
  }, [group]);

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
              <CardTitle>Members</CardTitle>
              <Button variant="outline" size="sm" data-testid="button-add-person">
                <UserPlus className="w-4 h-4 mr-2" />
                Add Person
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50" data-testid="member-current-user">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={(user as any).profileImageUrl} />
                  <AvatarFallback>
                    {((user as any).firstName?.[0] || "") + ((user as any).lastName?.[0] || "")}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="font-medium" data-testid="text-member-name">
                    {(user as any).firstName} {(user as any).lastName} (You)
                  </p>
                  <p className="text-sm text-muted-foreground capitalize" data-testid="text-member-role">
                    {(user as any).role}
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground text-center py-4" data-testid="text-no-members">
                Member list feature coming soon
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
