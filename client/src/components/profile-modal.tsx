import { useState, useEffect, memo } from "react";
import { Dialog, DialogContent, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  User, 
  Mail, 
  Phone, 
  Settings, 
  Award, 
  Briefcase, 
  Star,
  Grid3x3,
  MessageSquare,
  Users
} from "lucide-react";
import { EditProfileModal } from "./edit-profile-modal";
import { FirebaseReel, FirebaseGroup } from "@/types/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { getAvatarEmoji } from "@/lib/avatarEmoji";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  isAdmin?: boolean;
}

export const ProfileModal = memo(function ProfileModal({ isOpen, onClose, user, isAdmin = false }: ProfileModalProps) {
  const [showEditModal, setShowEditModal] = useState(false);
  const [userReels, setUserReels] = useState<FirebaseReel[]>([]);
  const [userGroups, setUserGroups] = useState<FirebaseGroup[]>([]);
  const [loading, setLoading] = useState(false);

  const isEditor = user?.role === 'editor';
  const isClient = user?.role === 'client';
  const isOwnProfile = true;
  const isAdminView = isAdmin;

  const anonymousName = user?.anonymousName || "Anonymous User";
  const displayName = isAdminView ? (user?.name || user?.firstName || "User Name") : anonymousName;
  const bio = user?.editorProfile?.bio || user?.clientProfile?.editPreferences || "";
  const specialties = user?.editorProfile?.specialties || [];
  const editorProfile = user?.editorProfile;
  const clientProfile = user?.clientProfile;

  useEffect(() => {
    const fetchUserData = async () => {
      if (!db || !user) return;
      
      const userUid = user.uid;
      const cacheKey = `profile_cache_${userUid}`;
      let hasCache = false;
      
      try {
        const cachedData = localStorage.getItem(cacheKey);
        if (cachedData) {
          const parsed = JSON.parse(cachedData);
          const cachedAge = Date.now() - (parsed.cachedAt || 0);
          const maxAge = 5 * 60 * 1000;
          
          if (cachedAge < maxAge) {
            setUserReels(parsed.reels.map((r: any) => ({
              ...r,
              timestamp: r.timestamp ? new Date(r.timestamp) : new Date()
            })));
            setUserGroups(parsed.groups);
            hasCache = true;
          } else {
            setUserReels([]);
            setUserGroups([]);
          }
        } else {
          setUserReels([]);
          setUserGroups([]);
        }
      } catch (error) {
        console.error('Error loading cache:', error);
        setUserReels([]);
        setUserGroups([]);
      }

      if (!hasCache) {
        setLoading(true);
      }

      try {
        const reelsQuery = query(
          collection(db, 'reels'),
          where('uploaderId', '==', userUid)
        );
        const reelsSnapshot = await getDocs(reelsQuery);
        const reels = reelsSnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            ...data,
            timestamp: data.timestamp?.toDate ? data.timestamp.toDate() : data.timestamp
          } as FirebaseReel;
        });
        reels.sort((a, b) => {
          const aTime = a.timestamp instanceof Date ? a.timestamp.getTime() : 0;
          const bTime = b.timestamp instanceof Date ? b.timestamp.getTime() : 0;
          return bTime - aTime;
        });
        setUserReels(reels);

        const groupsSnapshot = await getDocs(collection(db, 'groups'));
        const groups = groupsSnapshot.docs
          .map((doc) => ({ id: doc.id, ...doc.data() } as FirebaseGroup))
          .filter((group) => group.members?.includes(userUid));
        setUserGroups(groups);

        try {
          localStorage.setItem(cacheKey, JSON.stringify({
            reels: reels.map(r => ({ ...r, timestamp: r.timestamp?.getTime?.() || r.timestamp })),
            groups,
            cachedAt: Date.now()
          }));
        } catch (cacheError) {
          console.error('Error saving to cache:', cacheError);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (isOpen) {
      fetchUserData();
    }
  }, [user, isOpen]);

  if (!user) return null;

  const renderClientProfile = () => (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-start gap-6">
        <Avatar className="w-24 h-24">
          <AvatarImage src={user.profilePic} />
          <AvatarFallback className="text-5xl">
            {getAvatarEmoji(user.uid || user.email || 'client')}
          </AvatarFallback>
        </Avatar>
        
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-2xl font-bold" data-testid="text-profile-name">{displayName}</h2>
            {isOwnProfile && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowEditModal(true)}
                data-testid="button-edit-profile"
              >
                <Settings className="w-4 h-4 mr-2" />
                Edit Profile
              </Button>
            )}
          </div>
          
          {clientProfile?.editorTypeNeeded && (
            <p className="text-sm text-muted-foreground mb-3" data-testid="text-tagline">
              Looking for editors specializing in {clientProfile.editorTypeNeeded}
            </p>
          )}

          {isAdminView && (
            <div className="space-y-1 text-sm">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Mail className="w-4 h-4" />
                <span data-testid="text-email">{user.email}</span>
              </div>
              {user.phone && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="w-4 h-4" />
                  <span data-testid="text-phone">{user.phone}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Separator />

      {/* Bio */}
      {bio && (
        <div>
          <h3 className="font-semibold mb-2">Category Preferences</h3>
          <p className="text-sm text-muted-foreground" data-testid="text-bio">{bio}</p>
        </div>
      )}

      {/* Groups */}
      <div>
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <Users className="w-4 h-4" />
          Joined Groups ({userGroups.length})
        </h3>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : userGroups.length > 0 ? (
          <div className="space-y-2">
            {userGroups.map((group) => (
              <Card key={group.id} data-testid={`card-group-${group.id}`}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-medium" data-testid={`text-group-name-${group.id}`}>{group.name}</h4>
                      <p className="text-sm text-muted-foreground">{group.description}</p>
                    </div>
                    <MessageSquare className="w-5 h-5 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No groups joined yet</p>
        )}
      </div>
    </div>
  );

  const renderEditorProfile = () => {
    const stats = {
      projects: editorProfile?.totalProjects || 0,
      rating: editorProfile?.rating || 0,
      completionRate: editorProfile?.completionRate || 0,
    };

    return (
      <div className="space-y-6">
        {/* Header Section - Instagram Style */}
        <div className="flex items-start gap-6">
          <Avatar className="w-24 h-24">
            <AvatarImage src={user.profilePic} />
            <AvatarFallback className="text-5xl">
              {getAvatarEmoji(user.uid || user.email || 'editor')}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h2 className="text-2xl font-bold" data-testid="text-profile-name">
                  {isAdminView ? (user.name || user.firstName || anonymousName) : anonymousName}
                </h2>
                {editorProfile?.title && (
                  <p className="text-sm text-muted-foreground" data-testid="text-title">
                    {editorProfile.title}
                  </p>
                )}
                
                {/* Admin-only contact details for editors */}
                {isAdminView && (
                  <div className="space-y-1 text-sm mt-2">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Mail className="w-4 h-4" />
                      <span data-testid="text-email">{user.email}</span>
                    </div>
                    {user.phone && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Phone className="w-4 h-4" />
                        <span data-testid="text-phone">{user.phone}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {isOwnProfile && (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => setShowEditModal(true)}
                  data-testid="button-edit-profile"
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Edit Profile
                </Button>
              )}
            </div>

            {/* Stats */}
            <div className="flex gap-6 my-3">
              <div className="text-center">
                <div className="font-bold text-lg" data-testid="text-projects">{stats.projects}</div>
                <div className="text-sm text-muted-foreground">Projects</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg flex items-center gap-1" data-testid="text-rating">
                  {stats.rating} <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                </div>
                <div className="text-sm text-muted-foreground">Rating</div>
              </div>
              <div className="text-center">
                <div className="font-bold text-lg" data-testid="text-completion">{stats.completionRate}%</div>
                <div className="text-sm text-muted-foreground">Completion</div>
              </div>
            </div>

            {/* View Stats Button */}
            {isOwnProfile && (
              <Button variant="secondary" size="sm" data-testid="button-view-stats">
                <Award className="w-4 h-4 mr-2" />
                View Stats
              </Button>
            )}
          </div>
        </div>

        <Separator />

        {/* Bio */}
        {bio && (
          <div>
            <p className="text-sm" data-testid="text-bio">{bio}</p>
          </div>
        )}

        {/* Specialties */}
        {specialties.length > 0 && (
          <div>
            <h3 className="font-semibold mb-2">Specialties</h3>
            <div className="flex flex-wrap gap-2">
              {specialties.map((specialty: string, idx: number) => (
                <Badge key={idx} variant="secondary" data-testid={`badge-specialty-${idx}`}>
                  {specialty}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Tabs for Portfolio, Bids, Completed */}
        <Tabs defaultValue="portfolio" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="portfolio" data-testid="tab-portfolio">
              <Grid3x3 className="w-4 h-4 mr-2" />
              Portfolio
            </TabsTrigger>
            <TabsTrigger value="bids" data-testid="tab-bids">
              <Briefcase className="w-4 h-4 mr-2" />
              Bids
            </TabsTrigger>
            <TabsTrigger value="completed" data-testid="tab-completed">
              <Award className="w-4 h-4 mr-2" />
              Completed
            </TabsTrigger>
          </TabsList>

          <TabsContent value="portfolio" className="mt-4">
            {loading ? (
              <div className="grid grid-cols-3 gap-2">
                {[...Array(6)].map((_, i) => (
                  <Skeleton key={i} className="aspect-square w-full" />
                ))}
              </div>
            ) : userReels.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {userReels.slice(0, 9).map((reel) => (
                  <div 
                    key={reel.id} 
                    className="aspect-square bg-muted rounded-lg overflow-hidden cursor-pointer hover:opacity-80 transition-opacity"
                    data-testid={`reel-${reel.id}`}
                  >
                    <video 
                      src={reel.videoURL} 
                      className="w-full h-full object-cover"
                      preload="metadata"
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No portfolio items yet
              </div>
            )}
          </TabsContent>

          <TabsContent value="bids" className="mt-4">
            <div className="text-center py-8 text-muted-foreground">
              No active bids
            </div>
          </TabsContent>

          <TabsContent value="completed" className="mt-4">
            <div className="text-center py-8 text-muted-foreground">
              No completed projects yet
            </div>
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-3xl max-h-[90vh]" data-testid="dialog-profile">
          <DialogDescription className="sr-only">
            View {isClient ? 'client' : 'editor'} profile details
          </DialogDescription>
          <ScrollArea className="h-full pr-4">
            {isClient ? renderClientProfile() : renderEditorProfile()}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      <EditProfileModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        user={user}
      />
    </>
  );
});
