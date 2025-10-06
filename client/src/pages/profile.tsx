import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Plus, Menu, Grid3x3, Clapperboard, BookmarkIcon, UserCircle2, Star, Award, TrendingUp, Heart } from "lucide-react";
import { EditProfileModal } from "@/components/edit-profile-modal";

type TabType = 'portfolio' | 'liked' | 'mentions';

export default function Profile() {
  const { user } = useAuth();
  const [showEditModal, setShowEditModal] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('portfolio');

  if (!user) {
    return <div>Loading...</div>;
  }

  const isAdmin = (user as any).role === 'admin';
  const anonymousName = (user as any).anonymousName || "Anonymous User";
  const displayName = isAdmin ? ((user as any).firstName || "User Name") : anonymousName;
  const userHandle = (user as any).anonymousName || `${(user as any).firstName || "user"}_${(user as any).lastName || "name"}`.toLowerCase();
  const userRole = (user as any).role;
  const bio = (user as any).editorProfile?.bio || "";
  const specialties = (user as any).editorProfile?.specialties || [];
  const editorProfile = (user as any).editorProfile;
  const clientProfile = (user as any).clientProfile;

  const isEditor = userRole === 'editor';

  const userId = (user as any).id;

  const { data: userReels = [], isLoading: reelsLoading } = useQuery<any[]>({
    queryKey: ['/api/users', userId, 'reels'],
    enabled: !!userId && (activeTab === 'portfolio' || activeTab === 'mentions'),
  });

  const { data: likedReels = [], isLoading: likedLoading } = useQuery<any[]>({
    queryKey: ['/api/users', userId, 'liked-reels'],
    enabled: !!userId && activeTab === 'liked',
  });

  const { data: mentions = [], isLoading: mentionsLoading } = useQuery<any[]>({
    queryKey: ['/api/users', userId, 'mentions'],
    enabled: !!userId && activeTab === 'mentions',
  });

  const renderTabContent = () => {
    if (activeTab === 'portfolio') {
      if (reelsLoading) {
        return (
          <div className="py-20 text-center" data-testid="loading-reels">
            <p className="text-gray-400">Loading...</p>
          </div>
        );
      }

      if (userReels.length === 0) {
        return (
          <div className="py-20 text-center" data-testid="no-posts-message">
            <p className="text-gray-400 text-lg">
              {isEditor ? "Upload your portfolio" : "No projects yet"}
            </p>
          </div>
        );
      }

      return (
        <div className="grid grid-cols-3 gap-1 p-1" data-testid="reels-grid">
          {userReels.map((reel: any) => (
            <div
              key={reel.id}
              className="aspect-square bg-[#363636] relative cursor-pointer hover:opacity-80 transition-opacity"
              data-testid={`reel-${reel.id}`}
            >
              {reel.thumbnailUrl ? (
                <img
                  src={reel.thumbnailUrl}
                  alt={reel.caption || 'Reel'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Clapperboard className="w-12 h-12 text-gray-600" />
                </div>
              )}
              <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-sm">
                <Heart className="w-4 h-4" fill="white" />
                <span>{reel.likesCount || 0}</span>
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (activeTab === 'liked') {
      if (likedLoading) {
        return (
          <div className="py-20 text-center" data-testid="loading-liked">
            <p className="text-gray-400">Loading...</p>
          </div>
        );
      }

      if (likedReels.length === 0) {
        return (
          <div className="py-20 text-center" data-testid="no-liked-message">
            <p className="text-gray-400 text-lg">No liked reels yet</p>
          </div>
        );
      }

      return (
        <div className="grid grid-cols-3 gap-1 p-1" data-testid="liked-reels-grid">
          {likedReels.map((reel: any) => (
            <div
              key={reel.id}
              className="aspect-square bg-[#363636] relative cursor-pointer hover:opacity-80 transition-opacity"
              data-testid={`liked-reel-${reel.id}`}
            >
              {reel.thumbnailUrl ? (
                <img
                  src={reel.thumbnailUrl}
                  alt={reel.caption || 'Reel'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Clapperboard className="w-12 h-12 text-gray-600" />
                </div>
              )}
              <div className="absolute bottom-2 left-2 flex items-center gap-1 text-white text-sm">
                <Heart className="w-4 h-4" fill="white" />
                <span>{reel.likesCount || 0}</span>
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (activeTab === 'mentions') {
      if (mentionsLoading) {
        return (
          <div className="py-20 text-center" data-testid="loading-mentions">
            <p className="text-gray-400">Loading...</p>
          </div>
        );
      }

      return (
        <div className="flex flex-col md:flex-row min-h-[400px]" data-testid="mentions-section">
          <div className="md:w-[70%] p-4 border-r border-[#363636]" data-testid="mentions-list">
            <h3 className="text-lg font-semibold mb-4">Mentions</h3>
            {mentions.length === 0 ? (
              <p className="text-gray-400 text-center py-10">No mentions yet</p>
            ) : (
              <div className="space-y-4">
                {mentions.map((mention: any) => (
                  <div
                    key={mention.id}
                    className="bg-[#262626] p-4 rounded-lg"
                    data-testid={`mention-${mention.id}`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={mention.mentioner?.profileImageUrl} />
                        <AvatarFallback className="bg-gray-700 text-white text-xs">
                          {mention.mentioner?.anonymousName?.charAt(0).toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm text-gray-300">
                        {mention.mentioner?.anonymousName || 'User'} mentioned you
                      </span>
                    </div>
                    {mention.content && (
                      <p className="text-sm text-gray-400 mb-2">{mention.content}</p>
                    )}
                    {mention.reel && (
                      <div className="flex gap-2 items-center">
                        <div className="w-16 h-16 bg-[#363636] rounded flex items-center justify-center">
                          {mention.reel.thumbnailUrl ? (
                            <img
                              src={mention.reel.thumbnailUrl}
                              alt="Reel"
                              className="w-full h-full object-cover rounded"
                            />
                          ) : (
                            <Clapperboard className="w-6 h-6 text-gray-600" />
                          )}
                        </div>
                        <span className="text-xs text-gray-500">
                          {new Date(mention.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="md:w-[30%] p-4" data-testid="likes-received">
            <h3 className="text-lg font-semibold mb-4">Likes on Your Reels</h3>
            {userReels.length === 0 ? (
              <p className="text-gray-400 text-center py-10 text-sm">No reels posted yet</p>
            ) : (
              <div className="space-y-3">
                {userReels.slice(0, 5).map((reel: any) => (
                  <div
                    key={reel.id}
                    className="flex items-center gap-3"
                    data-testid={`reel-likes-${reel.id}`}
                  >
                    <div className="w-12 h-12 bg-[#363636] rounded flex-shrink-0">
                      {reel.thumbnailUrl ? (
                        <img
                          src={reel.thumbnailUrl}
                          alt="Reel"
                          className="w-full h-full object-cover rounded"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Clapperboard className="w-5 h-5 text-gray-600" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-300 truncate">
                        {reel.caption || 'Untitled'}
                      </p>
                      <div className="flex items-center gap-1 text-xs text-gray-500">
                        <Heart className="w-3 h-3" fill="currentColor" />
                        <span>{reel.likesCount || 0} likes</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#1a1a1a] text-white" data-testid="page-profile">
      <div className="max-w-2xl mx-auto">
        <div className="bg-[#262626] px-4 py-3 flex items-center justify-between border-b border-[#363636]">
          <div className="flex items-center gap-2">
            <span className="font-semibold" data-testid="text-username">{userHandle}</span>
            <span className="text-red-500">🎬</span>
            {isEditor && (
              <span className="text-xs bg-purple-600 px-2 py-0.5 rounded-full" data-testid="badge-editor">
                Editor
              </span>
            )}
          </div>
          <div className="flex items-center gap-4">
            <button 
              data-testid="button-add" 
              className="p-1"
              onClick={() => {}}
            >
              <Plus className="w-6 h-6" />
            </button>
            <button data-testid="button-menu" className="p-1">
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="px-4 pt-4 pb-6">
          <div className="flex items-start gap-6 mb-4">
            <Avatar className="w-20 h-20 border-2 border-gray-600" data-testid="avatar-profile">
              <AvatarImage src={(user as any).profileImageUrl} />
              <AvatarFallback className="bg-gray-700 text-white text-2xl">
                {displayName.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 flex justify-around items-center">
              {isEditor ? (
                <>
                  <div className="text-center" data-testid="stat-projects">
                    <div className="font-semibold text-lg">{editorProfile?.totalProjects || 0}</div>
                    <div className="text-sm text-gray-400">Projects</div>
                  </div>
                  <div className="text-center" data-testid="stat-rating">
                    <div className="font-semibold text-lg flex items-center justify-center gap-1">
                      {editorProfile?.rating || '0.00'}
                      <Star className="w-4 h-4 text-yellow-500" />
                    </div>
                    <div className="text-sm text-gray-400">Rating</div>
                  </div>
                  <div className="text-center" data-testid="stat-completion">
                    <div className="font-semibold text-lg">{editorProfile?.completionRate || '0'}%</div>
                    <div className="text-sm text-gray-400">Completion</div>
                  </div>
                </>
              ) : (
                <>
                  <div className="text-center" data-testid="stat-projects">
                    <div className="font-semibold text-lg">0</div>
                    <div className="text-sm text-gray-400">Projects</div>
                  </div>
                  <div className="text-center" data-testid="stat-groups">
                    <div className="font-semibold text-lg">0</div>
                    <div className="text-sm text-gray-400">Groups</div>
                  </div>
                  <div className="text-center" data-testid="stat-saved">
                    <div className="font-semibold text-lg">0</div>
                    <div className="text-sm text-gray-400">Saved</div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="mb-4">
            <div className="font-semibold mb-1" data-testid="text-display-name">{displayName}</div>
            {isEditor && editorProfile?.title && (
              <p className="text-sm text-purple-400 mb-1" data-testid="text-title">{editorProfile.title}</p>
            )}
            {bio && (
              <p className="text-sm text-gray-300 mb-2" data-testid="text-bio">{bio}</p>
            )}
            {specialties.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {specialties.map((tag: string, index: number) => (
                  <span 
                    key={index}
                    className="px-2 py-0.5 text-xs bg-[#363636] rounded-full text-gray-300"
                    data-testid={`tag-${index}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            
            {isAdmin && (
              <div className="mt-3 p-3 bg-[#363636] rounded-lg space-y-1">
                <p className="text-xs text-yellow-400 font-semibold mb-2">Admin Only - Personal Details</p>
                {(user as any).phone && (
                  <p className="text-xs text-gray-300" data-testid="text-phone">
                    <span className="text-gray-400">Phone:</span> {(user as any).phone}
                  </p>
                )}
                {(user as any).instagram && (
                  <p className="text-xs text-gray-300" data-testid="text-instagram">
                    <span className="text-gray-400">Instagram:</span> {(user as any).instagram}
                  </p>
                )}
                {(user as any).email && (
                  <p className="text-xs text-gray-300" data-testid="text-email">
                    <span className="text-gray-400">Email:</span> {(user as any).email}
                  </p>
                )}
                {userRole === 'client' && clientProfile?.editPreferences && (
                  <p className="text-xs text-gray-300" data-testid="text-edit-preferences">
                    <span className="text-gray-400">Looking for:</span> {clientProfile.editPreferences}
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button 
              variant="secondary" 
              className="flex-1 bg-[#363636] hover:bg-[#404040] text-white border-0 rounded-lg"
              data-testid="button-edit-profile"
              onClick={() => setShowEditModal(true)}
            >
              Edit Profile
            </Button>
            <Button 
              variant="secondary"
              className="bg-[#363636] hover:bg-[#404040] text-white border-0 rounded-lg px-3"
              data-testid="button-share-profile"
            >
              <UserCircle2 className="w-5 h-5" />
            </Button>
          </div>
        </div>

        <div className="border-t border-[#363636]">
          <div className="flex">
            {isEditor ? (
              <>
                <button
                  className={`flex-1 py-3 border-t ${
                    activeTab === 'portfolio' ? 'border-white' : 'border-transparent text-gray-500'
                  }`}
                  onClick={() => setActiveTab('portfolio')}
                  data-testid="tab-portfolio"
                >
                  <Grid3x3 className="w-6 h-6 mx-auto" />
                </button>
                <button
                  className={`flex-1 py-3 border-t ${
                    activeTab === 'liked' ? 'border-white' : 'border-transparent text-gray-500'
                  }`}
                  onClick={() => setActiveTab('liked')}
                  data-testid="tab-reviews"
                >
                  <Star className="w-6 h-6 mx-auto" />
                </button>
                <button
                  className={`flex-1 py-3 border-t ${
                    activeTab === 'mentions' ? 'border-white' : 'border-transparent text-gray-500'
                  }`}
                  onClick={() => setActiveTab('mentions')}
                  data-testid="tab-achievements"
                >
                  <Award className="w-6 h-6 mx-auto" />
                </button>
              </>
            ) : (
              <>
                <button
                  className={`flex-1 py-3 border-t ${
                    activeTab === 'portfolio' ? 'border-white' : 'border-transparent text-gray-500'
                  }`}
                  onClick={() => setActiveTab('portfolio')}
                  data-testid="tab-projects"
                >
                  <Grid3x3 className="w-6 h-6 mx-auto" />
                </button>
                <button
                  className={`flex-1 py-3 border-t ${
                    activeTab === 'liked' ? 'border-white' : 'border-transparent text-gray-500'
                  }`}
                  onClick={() => setActiveTab('liked')}
                  data-testid="tab-saved"
                >
                  <BookmarkIcon className="w-6 h-6 mx-auto" />
                </button>
                <button
                  className={`flex-1 py-3 border-t ${
                    activeTab === 'mentions' ? 'border-white' : 'border-transparent text-gray-500'
                  }`}
                  onClick={() => setActiveTab('mentions')}
                  data-testid="tab-groups"
                >
                  <UserCircle2 className="w-6 h-6 mx-auto" />
                </button>
              </>
            )}
          </div>
        </div>

        {renderTabContent()}

        <div className="p-8 text-center">
          <Button 
            onClick={async () => {
              try {
                await fetch('/api/auth/logout', {
                  method: 'POST',
                  credentials: 'include',
                });
                window.location.href = '/';
              } catch (error) {
                console.error('Logout failed:', error);
                window.location.href = '/';
              }
            }}
            variant="ghost"
            className="text-gray-400 hover:text-white"
            data-testid="button-logout"
          >
            Sign Out
          </Button>
        </div>
      </div>

      <EditProfileModal 
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        user={user}
      />
    </div>
  );
}
