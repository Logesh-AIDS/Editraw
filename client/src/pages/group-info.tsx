import { useEffect, useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Edit2, Users, LogOut, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { FirebaseGroup, FirebaseUser } from "@/types/firebase";
import { getGroup, updateGroup, leaveGroup, removeMember } from "@/lib/firebaseGroups";
import { getUser } from "@/lib/firebaseUsers";
import { getAvatarEmoji } from "@/lib/avatarEmoji";

export default function GroupInfo() {
  const params = useParams<{ groupId: string }>();
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [group, setGroup] = useState<FirebaseGroup | null>(null);
  const [members, setMembers] = useState<FirebaseUser[]>([]);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!params.groupId) return;

    const loadGroupData = async () => {
      try {
        const groupData = await getGroup(params.groupId);
        if (groupData) {
          setGroup(groupData);
          setGroupName(groupData.name);
          setDescription(groupData.description);

          const memberPromises = groupData.members.map((uid) => getUser(uid));
          const membersData = await Promise.all(memberPromises);
          setMembers(membersData.filter((m) => m !== null) as FirebaseUser[]);
        } else {
          toast({
            title: "Error",
            description: "Group not found",
            variant: "destructive",
          });
          setLocation("/");
        }
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to load group",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadGroupData();
  }, [params.groupId]);

  const handleSaveName = async () => {
    if (!groupName.trim() || !params.groupId) return;

    try {
      await updateGroup(params.groupId, { name: groupName });
      toast({
        title: "Success",
        description: "Group name updated",
      });
      setIsEditingName(false);
      if (group) {
        setGroup({ ...group, name: groupName });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update name",
        variant: "destructive",
      });
    }
  };

  const handleSaveDescription = async () => {
    if (!params.groupId) return;

    try {
      await updateGroup(params.groupId, { description });
      toast({
        title: "Success",
        description: "Group description updated",
      });
      setIsEditingDescription(false);
      if (group) {
        setGroup({ ...group, description });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update description",
        variant: "destructive",
      });
    }
  };

  const handleLeaveGroup = async () => {
    if (!params.groupId || !user) return;

    try {
      await leaveGroup(params.groupId, user.uid);
      toast({
        title: "Success",
        description: "You have left the group",
      });
      setLocation("/");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to leave group",
        variant: "destructive",
      });
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!params.groupId) return;

    try {
      await removeMember(params.groupId, memberId);
      toast({
        title: "Success",
        description: "Member removed from group",
      });
      setMembers((prev) => prev.filter((m) => m.uid !== memberId));
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to remove member",
        variant: "destructive",
      });
    }
  };

  if (loading || !group) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  const isMember = group.members.includes(user?.uid || '');

  return (
    <div className="min-h-screen bg-background" data-testid="page-group-info">
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Link href={`/groups/${params.groupId}`}>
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
                <AvatarFallback className="text-4xl">
                  {getAvatarEmoji(group?.id || 'group')}
                </AvatarFallback>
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
                      <Button size="sm" onClick={handleSaveName} data-testid="button-save-name">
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
                <p className="text-muted-foreground" data-testid="text-member-count">
                  {group.members.length} members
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
                      <Button onClick={handleSaveDescription} data-testid="button-save-description">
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
              {isMember && !isAdmin && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleLeaveGroup}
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
                  const isCurrentUser = member.uid === user?.uid;
                  const isClient = member.role === 'client';
                  
                  let displayName = member.name;
                  let displayInfo = member.role;

                  if (!isAdmin && isClient) {
                    displayName = 'Anonymous Client';
                    displayInfo = 'client';
                  }

                  return (
                    <div
                      key={member.uid}
                      className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                      data-testid={`member-${member.uid}`}
                    >
                      <Avatar className="w-10 h-10">
                        <AvatarFallback className="text-lg">
                          {getAvatarEmoji(member.uid || member.email || 'member')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-medium" data-testid={`text-member-name-${member.uid}`}>
                          {displayName} {isCurrentUser && '(You)'}
                        </p>
                        <p className="text-sm text-muted-foreground" data-testid={`text-member-info-${member.uid}`}>
                          {displayInfo}
                        </p>
                        {isAdmin && member.email && (
                          <p className="text-xs text-muted-foreground" data-testid={`text-member-email-${member.uid}`}>
                            Email: {member.email}
                          </p>
                        )}
                        {isAdmin && member.phone && (
                          <p className="text-xs text-muted-foreground" data-testid={`text-member-phone-${member.uid}`}>
                            Phone: {member.phone}
                          </p>
                        )}
                      </div>
                      {isAdmin && !isCurrentUser && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRemoveMember(member.uid)}
                          data-testid={`button-remove-${member.uid}`}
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
