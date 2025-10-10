import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Plus, Menu, Grid3x3, Clapperboard, BookmarkIcon, UserCircle2, Star, Award, Heart, Mail, Phone, MessageSquare, Upload, LogOut, X } from "lucide-react";
import { EditProfileModal } from "@/components/edit-profile-modal";
import { Card } from "@/components/ui/card";
import { AuthenticatedLayout } from "@/components/authenticated-layout";
import { FirebaseReel } from "@/types/firebase";
import { uploadReel, deleteReel } from "@/lib/firebaseReels";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { getAvatarEmoji } from "@/lib/avatarEmoji";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type TabType = 'portfolio' | 'liked' | 'mentions';

export default function Profile() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const [showEditModal, setShowEditModal] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>('portfolio');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [userReels, setUserReels] = useState<FirebaseReel[]>([]);
  const [reelsLoading, setReelsLoading] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);

  // Callback to refresh profile data after update
  const handleProfileUpdate = () => {
    // Force a re-render with updated data
    setRefreshKey(prev => prev + 1);
    // The Firebase onAuthChange listener in AuthContext will pick up changes
    // after a brief moment, or we can manually trigger a window location update
    // without reload by using the router
  };

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#1a1a1a] text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!user) {
    window.location.href = '/login';
    return null;
  }

  const isAdmin = (user as any).role === 'admin';
  const anonymousName = (user as any).anonymousName || "Anonymous User";
  const displayName = isAdmin ? ((user as any).firstName || "User Name") : anonymousName;
  const userRole = (user as any).role;
  const bio = (user as any).editorProfile?.bio || (user as any).clientProfile?.editPreferences || "";
  const specialties = (user as any).editorProfile?.specialties || [];
  const editorProfile = (user as any).editorProfile;
  const clientProfile = (user as any).clientProfile;

  const isEditor = userRole === 'editor';
  const isClient = userRole === 'client';

  // Fetch user's reels from Firebase - async in background
  useEffect(() => {
    const fetchUserReels = async () => {
      if (!db || !user) return;
      
      setReelsLoading(true);
      try {
        const userUid = (user as any).uid;
        const q = query(
          collection(db, 'reels'),
          where('uploaderId', '==', userUid)
        );
        const reelsSnapshot = await getDocs(q);
        const reels = reelsSnapshot.docs.map((doc) => ({ 
          id: doc.id, 
          ...doc.data() 
        } as FirebaseReel));
        // Sort in JavaScript instead of Firestore to avoid index requirement
        reels.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        setUserReels(reels);
      } catch (error) {
        console.error('Error fetching reels:', error);
      } finally {
        setReelsLoading(false);
      }
    };

    fetchUserReels();
  }, [user]);

  const likedReels: any[] = [];
  const likedLoading = false;
  const mentions: any[] = [];
  const mentionsLoading = false;

  const handleLogout = async () => {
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
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        // Validate file format
        const validFormats = ['video/mp4', 'video/quicktime', 'video/x-m4v'];
        if (!validFormats.includes(file.type)) {
          toast({
            title: "Invalid format",
            description: "Please select an MP4 or MOV file",
            variant: "destructive",
          });
          return;
        }

        // Revoke previous preview URL if exists
        if (videoPreviewUrl) {
          URL.revokeObjectURL(videoPreviewUrl);
        }

        setSelectedFile(file);
        
        // Create preview URL
        const url = URL.createObjectURL(file);
        setVideoPreviewUrl(url);
        
        // Check video duration using a temporary video element
        const tempVideo = document.createElement('video');
        tempVideo.preload = 'metadata';
        tempVideo.onloadedmetadata = () => {
          const duration = tempVideo.duration;
          setVideoDuration(duration);
          
          if (duration > 60) {
            toast({
              title: "Video too long",
              description: "Please select a video that is 60 seconds or less",
              variant: "destructive",
            });
            // Clean up the preview
            URL.revokeObjectURL(url);
            setSelectedFile(null);
            setVideoPreviewUrl(null);
            setVideoDuration(0);
          }
          // Note: We don't revoke the URL here anymore - it will be revoked when modal closes or upload succeeds
        };
        tempVideo.src = url;
      } else {
        toast({
          title: "Invalid file",
          description: "Please select a video file",
          variant: "destructive",
        });
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !user) return;

    setUploading(true);
    try {
      const userUid = (user as any).uid;
      await uploadReel(
        selectedFile,
        userUid,
        "",
        caption,
        (progress) => setUploadProgress(progress)
      );

      toast({
        title: "Success",
        description: "Video uploaded successfully",
      });

      setUploadModalOpen(false);
      setSelectedFile(null);
      setCaption("");
      setUploadProgress(0);
      if (videoPreviewUrl) {
        URL.revokeObjectURL(videoPreviewUrl);
        setVideoPreviewUrl(null);
      }
      setVideoDuration(0);
      
      // Reload reels
      if (db) {
        const q = query(
          collection(db, 'reels'),
          where('uploaderId', '==', userUid)
        );
        const reelsSnapshot = await getDocs(q);
        const reels = reelsSnapshot.docs.map((doc) => ({ 
          id: doc.id, 
          ...doc.data() 
        } as FirebaseReel));
        reels.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        setUserReels(reels);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to upload video",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteReel = async (reelId: string, videoURL: string) => {
    try {
      await deleteReel(reelId, videoURL);
      toast({
        title: "Success",
        description: "Video deleted successfully",
      });
      
      // Reload reels
      if (db && user) {
        const userUid = (user as any).uid;
        const q = query(
          collection(db, 'reels'),
          where('uploaderId', '==', userUid)
        );
        const reelsSnapshot = await getDocs(q);
        const reels = reelsSnapshot.docs.map((doc) => ({ 
          id: doc.id, 
          ...doc.data() 
        } as FirebaseReel));
        reels.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        setUserReels(reels);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete video",
        variant: "destructive",
      });
    }
  };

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
          {userReels.map((reel: FirebaseReel) => (
            <div
              key={reel.id}
              className="aspect-square bg-[#363636] relative cursor-pointer group"
              data-testid={`reel-${reel.id}`}
            >
              <video
                src={reel.videoURL}
                className="w-full h-full object-cover"
                onClick={(e) => {
                  const video = e.currentTarget;
                  if (video.paused) {
                    video.play();
                  } else {
                    video.pause();
                  }
                }}
              />
              {isEditor && (
                <button
                  onClick={() => handleDeleteReel(reel.id, reel.videoURL)}
                  className="absolute top-2 right-2 bg-red-500 p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Clapperboard className="w-4 h-4 text-white" />
                </button>
              )}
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
                        <AvatarFallback className="text-sm">
                          {getAvatarEmoji(mention.mentioner?.uid || mention.mentioner?.email || 'user')}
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

  // CLIENT PROFILE - WhatsApp-like minimal layout
  if (isClient) {
    return (
      <AuthenticatedLayout>
      <div className="min-h-screen bg-[#1a1a1a] text-white" data-testid="page-profile">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="bg-[#262626] px-4 py-4 flex items-center justify-between border-b border-[#363636]">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-lg" data-testid="text-username">Profile</span>
            </div>
            <button data-testid="button-menu" className="p-1">
              <Menu className="w-6 h-6" />
            </button>
          </div>

          {/* Profile Section - WhatsApp Style */}
          <div className="px-6 py-8">
            <div className="flex flex-col items-center text-center mb-8">
              {/* Avatar */}
              <Avatar className="w-32 h-32 mb-4 border-4 border-[#363636]" data-testid="avatar-profile">
                <AvatarImage src={(user as any).profileImageUrl} />
                <AvatarFallback className="text-6xl">
                  {getAvatarEmoji((user as any).uid || (user as any).email || 'user')}
                </AvatarFallback>
              </Avatar>

              {/* Anonymous Name */}
              <h2 className="text-2xl font-semibold mb-1" data-testid="text-display-name">{anonymousName}</h2>
              <p className="text-sm text-gray-400 mb-4">Client</p>

              {/* Bio/Preferences */}
              {(bio || clientProfile?.editorTypeNeeded) && (
                <div className="w-full max-w-md">
                  <Card className="bg-[#262626] border-[#363636] p-4 mb-4">
                    {bio && (
                      <p className="text-sm text-gray-300 mb-3" data-testid="text-bio">{bio}</p>
                    )}
                    {clientProfile?.editorTypeNeeded && (
                      <div className="text-sm">
                        <span className="text-gray-400">Looking for: </span>
                        <span className="text-purple-400 font-medium">{clientProfile.editorTypeNeeded}</span>
                      </div>
                    )}
                  </Card>
                </div>
              )}

              {/* Admin Only Section - Shows real contact details */}
              {isAdmin && (
                <div className="w-full max-w-md">
                  <Card className="bg-yellow-900/20 border-yellow-600/30 p-4 mb-4">
                    <p className="text-xs text-yellow-400 font-semibold mb-3">Admin Only - Personal Details</p>
                    <div className="space-y-2 text-left">
                      {((user as any).firstName || (user as any).lastName) && (
                        <p className="text-sm text-gray-300" data-testid="text-real-name">
                          <span className="text-gray-400">Real Name:</span> {(user as any).firstName || ''} {(user as any).lastName || ''}
                        </p>
                      )}
                      {(user as any).email && (
                        <p className="text-sm text-gray-300 flex items-center gap-2" data-testid="text-email">
                          <Mail className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-400">Email:</span> {(user as any).email}
                        </p>
                      )}
                      {(user as any).phone && (
                        <p className="text-sm text-gray-300 flex items-center gap-2" data-testid="text-phone">
                          <Phone className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-400">Phone:</span> {(user as any).phone}
                        </p>
                      )}
                    </div>
                  </Card>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 w-full max-w-md">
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
                  className="bg-[#363636] hover:bg-[#404040] text-white border-0 rounded-lg px-4"
                  data-testid="button-share-profile"
                >
                  <UserCircle2 className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Info Cards */}
            <div className="space-y-3 max-w-md mx-auto mb-6">
              <Card className="bg-[#262626] border-[#363636] p-4 flex items-center gap-4">
                <div className="w-12 h-12 bg-purple-500/20 rounded-full flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-purple-400" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Active Projects</p>
                  <p className="text-2xl font-bold">0</p>
                </div>
              </Card>

              <Card className="bg-[#262626] border-[#363636] p-4 flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center">
                  <BookmarkIcon className="w-6 h-6 text-blue-400" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Saved Editors</p>
                  <p className="text-2xl font-bold">0</p>
                </div>
              </Card>
            </div>

            {/* Logout */}
            <div className="text-center pt-4">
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
                className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                data-testid="button-logout"
              >
                Sign Out
              </Button>
            </div>
          </div>
        </div>

        <EditProfileModal 
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          user={user}
          onProfileUpdated={handleProfileUpdate}
        />
      </div>
      </AuthenticatedLayout>
    );
  }

  // EDITOR PROFILE - Instagram-like professional layout
  return (
    <AuthenticatedLayout>
    <div className="min-h-screen bg-[#1a1a1a] text-white" data-testid="page-profile">
      <div className="max-w-2xl mx-auto">
        <div className="bg-[#262626] px-4 py-3 flex items-center justify-between border-b border-[#363636]">
          <div className="flex items-center gap-2">
            <span className="font-semibold" data-testid="text-username">
              {(user as any).firstName || anonymousName}
            </span>
            <span className="text-red-500">🎬</span>
            <span className="text-xs bg-purple-600 px-2 py-0.5 rounded-full" data-testid="badge-editor">
              Editor
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button 
              data-testid="button-logout-header" 
              className="p-1 hover:bg-[#363636] rounded-full transition-colors"
              onClick={() => setShowLogoutDialog(true)}
              title="Logout"
            >
              <LogOut className="w-5 h-5 text-red-400" />
            </button>
            <button data-testid="button-menu" className="p-1">
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="px-4 pt-4 pb-6">
          <div className="flex items-start gap-6 mb-4">
            <Avatar className="w-20 h-20 border-2 border-purple-500" data-testid="avatar-profile">
              <AvatarImage src={(user as any).profileImageUrl} />
              <AvatarFallback className="text-4xl">
                {getAvatarEmoji((user as any).uid || (user as any).email || 'user')}
              </AvatarFallback>
            </Avatar>

            <div className="flex-1 flex justify-around items-center">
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
            </div>
          </div>

          <div className="mb-4">
            <div className="font-semibold mb-1" data-testid="text-display-name">
              {(user as any).firstName || anonymousName} {(user as any).lastName || ''}
            </div>
            {editorProfile?.title && (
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
                    className="px-3 py-1 text-xs bg-purple-600/30 border border-purple-500/50 rounded-full text-purple-300"
                    data-testid={`tag-${index}`}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            
            {isAdmin && (
              <div className="mt-3 p-3 bg-yellow-900/20 border border-yellow-600/30 rounded-lg space-y-1">
                <p className="text-xs text-yellow-400 font-semibold mb-2">Admin Only - Contact Details</p>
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
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button 
              variant="secondary" 
              className="flex-1 bg-purple-600 hover:bg-purple-700 text-white border-0 rounded-lg font-medium"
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
            <button
              className={`flex-1 py-3 border-t ${
                activeTab === 'portfolio' ? 'border-purple-500' : 'border-transparent text-gray-500'
              }`}
              onClick={() => setActiveTab('portfolio')}
              data-testid="tab-portfolio"
            >
              <Grid3x3 className="w-6 h-6 mx-auto" />
            </button>
            <button
              className={`flex-1 py-3 border-t ${
                activeTab === 'liked' ? 'border-purple-500' : 'border-transparent text-gray-500'
              }`}
              onClick={() => setActiveTab('liked')}
              data-testid="tab-reviews"
            >
              <Star className="w-6 h-6 mx-auto" />
            </button>
            <button
              className={`flex-1 py-3 border-t ${
                activeTab === 'mentions' ? 'border-purple-500' : 'border-transparent text-gray-500'
              }`}
              onClick={() => setActiveTab('mentions')}
              data-testid="tab-achievements"
            >
              <Award className="w-6 h-6 mx-auto" />
            </button>
          </div>
        </div>

        {renderTabContent()}
      </div>

      {/* Floating Upload Button */}
      <button
        onClick={() => setUploadModalOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-200 flex items-center justify-center z-50"
        data-testid="button-floating-upload"
      >
        <Plus className="w-7 h-7 text-white" />
      </button>

      <EditProfileModal 
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        user={user}
        onProfileUpdated={handleProfileUpdate}
      />

      <Dialog open={uploadModalOpen} onOpenChange={(open) => {
        setUploadModalOpen(open);
        if (!open) {
          setSelectedFile(null);
          setCaption("");
          if (videoPreviewUrl) {
            URL.revokeObjectURL(videoPreviewUrl);
            setVideoPreviewUrl(null);
          }
          setVideoDuration(0);
        }
      }}>
        <DialogContent className="sm:max-w-[600px]" data-testid="modal-upload-video">
          <DialogHeader>
            <DialogTitle>Upload Reel</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="video-file">Video File (MP4/MOV, max 60 seconds) *</Label>
              <Input
                id="video-file"
                type="file"
                accept="video/mp4,video/quicktime,video/x-m4v"
                ref={fileInputRef}
                onChange={handleFileSelect}
                data-testid="input-video-file"
              />
              {selectedFile && (
                <div className="text-sm text-muted-foreground space-y-1">
                  <p>Selected: {selectedFile.name}</p>
                  {videoDuration > 0 && (
                    <p className="text-purple-400">Duration: {videoDuration.toFixed(1)}s</p>
                  )}
                </div>
              )}
            </div>

            {/* Video Preview */}
            {videoPreviewUrl && (
              <div className="space-y-2">
                <Label>Preview</Label>
                <div className="relative bg-black rounded-lg overflow-hidden aspect-video">
                  <video
                    ref={videoPreviewRef}
                    src={videoPreviewUrl}
                    controls
                    className="w-full h-full object-contain"
                    data-testid="video-preview"
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="caption">Caption (optional)</Label>
              <Textarea
                id="caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Add a caption to your reel..."
                maxLength={500}
                rows={3}
                data-testid="input-caption"
              />
              <p className="text-xs text-muted-foreground text-right">
                {caption.length}/500
              </p>
            </div>
            {uploading && (
              <div className="space-y-2">
                <Label>Upload Progress</Label>
                <Progress value={uploadProgress} data-testid="progress-upload" />
                <p className="text-sm text-center text-purple-400 font-medium">{Math.round(uploadProgress)}%</p>
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setUploadModalOpen(false);
                  setSelectedFile(null);
                  setCaption("");
                  if (videoPreviewUrl) {
                    URL.revokeObjectURL(videoPreviewUrl);
                    setVideoPreviewUrl(null);
                  }
                  setVideoDuration(0);
                }}
                disabled={uploading}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                disabled={!selectedFile || uploading || videoDuration > 60}
                className="bg-purple-600 hover:bg-purple-700"
                data-testid="button-upload-submit"
              >
                {uploading ? "Uploading..." : "Upload Reel"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <AlertDialogContent data-testid="dialog-logout-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure you want to log out?</AlertDialogTitle>
            <AlertDialogDescription>
              You will be redirected to the login screen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-logout">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700"
              data-testid="button-confirm-logout"
            >
              Log Out
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </AuthenticatedLayout>
  );
}
