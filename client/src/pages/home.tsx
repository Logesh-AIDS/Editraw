import { useEffect, useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Search, Users, Plus, MessageSquare, User } from "lucide-react";
import { FirebaseGroup } from "@/types/firebase";
import { onGroupsChange, createGroup, joinGroup, leaveGroup } from "@/lib/firebaseGroups";
import { CreateGroupModal } from "@/components/create-group-modal";
import { ProfileModal } from "@/components/profile-modal";
import { AuthenticatedLayout } from "@/components/authenticated-layout";
import { getAvatarEmoji } from "@/lib/avatarEmoji";

export default function Home() {
  const { user, loading, isAdmin } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [createGroupModalOpen, setCreateGroupModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [groups, setGroups] = useState<FirebaseGroup[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  useEffect(() => {
    if (!user) return;

    const unsubscribe = onGroupsChange((groupsData) => {
      setGroups(groupsData);
      setLoadingGroups(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleJoinGroup = async (groupId: string) => {
    if (!user) return;
    try {
      await joinGroup(groupId, user.uid);
      toast({
        title: "Success",
        description: "Joined group successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to join group",
        variant: "destructive",
      });
    }
  };

  const handleLeaveGroup = async (groupId: string) => {
    if (!user) return;
    try {
      await leaveGroup(groupId, user.uid);
      toast({
        title: "Success",
        description: "Left group successfully",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to leave group",
        variant: "destructive",
      });
    }
  };

  const handleCreateGroup = async (name: string, description: string) => {
    if (!user) return;
    try {
      await createGroup(name, description, user.uid);
      toast({
        title: "Success",
        description: "Group created successfully",
      });
      setCreateGroupModalOpen(false);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create group",
        variant: "destructive",
      });
    }
  };

  if (loading || loadingGroups) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  // Sort groups: joined groups first, then others
  const filteredGroups = groups
    .filter((group) => group.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => {
      const aJoined = a.members.includes(user?.uid || '');
      const bJoined = b.members.includes(user?.uid || '');
      if (aJoined && !bJoined) return -1;
      if (!aJoined && bJoined) return 1;
      return 0;
    });

  return (
    <AuthenticatedLayout>
    <div className="min-h-screen bg-background" data-testid="page-home">
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-primary">EditRaw</h1>
          <div 
            className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
            onClick={() => setProfileModalOpen(true)}
            data-testid="button-user-profile"
          >
            <div className="text-right">
              <p className="text-sm font-medium" data-testid="text-username">
                {user?.anonymousName || user?.name}
              </p>
              <p className="text-xs text-muted-foreground capitalize" data-testid="text-role">
                {user?.role}
              </p>
            </div>
            <Avatar className="w-10 h-10">
              <AvatarImage src={user?.profilePic} />
              <AvatarFallback className="text-xl">
                {getAvatarEmoji(user?.uid || user?.email || 'user')}
              </AvatarFallback>
            </Avatar>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search for groups..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12"
              data-testid="input-search"
            />
          </div>
        </div>

        {/* Unified Groups Section - Joined groups appear at top */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold" data-testid="heading-groups">
              Price Groups
            </h2>
            {isAdmin && (
              <Button
                onClick={() => setCreateGroupModalOpen(true)}
                data-testid="button-create-group"
              >
                <Plus className="w-4 h-4 mr-2" />
                Create Group
              </Button>
            )}
          </div>

          {filteredGroups.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No groups found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredGroups.map((group) => {
                const isMember = group.members.includes(user?.uid || '');
                return (
                  <Card 
                    key={group.id} 
                    className={`hover:shadow-lg transition-all ${isMember ? 'border-primary border-2' : ''}`}
                    data-testid={`card-group-${group.id}`}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <Users className="w-8 h-8 text-primary" />
                          {isMember && (
                            <Badge variant="default" className="text-xs">
                              Joined
                            </Badge>
                          )}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {group.members.length} members
                        </div>
                      </div>
                      <h3 className="text-lg font-semibold mb-2" data-testid={`text-group-name-${group.id}`}>
                        {group.name}
                      </h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        {group.description}
                      </p>
                      <div className="flex gap-2">
                        {isMember ? (
                          <>
                            <Link href={`/groups/${group.id}`} className="flex-1">
                              <Button variant="default" size="sm" className="w-full" data-testid={`button-chat-${group.id}`}>
                                <MessageSquare className="w-4 h-4 mr-2" />
                                Open Chat
                              </Button>
                            </Link>
                            {!isAdmin && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleLeaveGroup(group.id)}
                                data-testid={`button-leave-${group.id}`}
                              >
                                Leave
                              </Button>
                            )}
                          </>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full"
                            onClick={() => handleJoinGroup(group.id)}
                            data-testid={`button-join-${group.id}`}
                          >
                            Join Group
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <CreateGroupModal
        isOpen={createGroupModalOpen}
        onClose={() => setCreateGroupModalOpen(false)}
        onSubmit={handleCreateGroup}
      />
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        user={user}
        isAdmin={user?.role === 'admin' || isAdmin}
      />
    </div>
    </AuthenticatedLayout>
  );
}
