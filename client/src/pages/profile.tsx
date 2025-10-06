import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Plus, Menu, Grid3x3, Clapperboard, BookmarkIcon, UserCircle2, Star, Award, TrendingUp } from "lucide-react";
import { EditProfileModal } from "@/components/edit-profile-modal";

export default function Profile() {
  const { user } = useAuth();
  const [showEditModal, setShowEditModal] = useState(false);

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
                <button className="flex-1 py-3 border-t border-white" data-testid="tab-portfolio">
                  <Grid3x3 className="w-6 h-6 mx-auto" />
                </button>
                <button className="flex-1 py-3 border-t border-transparent text-gray-500" data-testid="tab-reviews">
                  <Star className="w-6 h-6 mx-auto" />
                </button>
                <button className="flex-1 py-3 border-t border-transparent text-gray-500" data-testid="tab-achievements">
                  <Award className="w-6 h-6 mx-auto" />
                </button>
              </>
            ) : (
              <>
                <button className="flex-1 py-3 border-t border-white" data-testid="tab-projects">
                  <Grid3x3 className="w-6 h-6 mx-auto" />
                </button>
                <button className="flex-1 py-3 border-t border-transparent text-gray-500" data-testid="tab-saved">
                  <BookmarkIcon className="w-6 h-6 mx-auto" />
                </button>
                <button className="flex-1 py-3 border-t border-transparent text-gray-500" data-testid="tab-groups">
                  <UserCircle2 className="w-6 h-6 mx-auto" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="py-20 text-center" data-testid="no-posts-message">
          <p className="text-gray-400 text-lg">
            {isEditor ? "Upload your portfolio" : "No projects yet"}
          </p>
        </div>

        <div className="p-8 text-center">
          <Button 
            onClick={() => window.location.href = "/api/logout"}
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
