import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { FirebaseReel } from "@/types/firebase";
import { getAllReels } from "@/lib/firebaseReels";
import { getUser } from "@/lib/firebaseUsers";
import { AuthenticatedLayout } from "@/components/authenticated-layout";
import { Heart, MessageCircle } from "lucide-react";

export default function Reels() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reels, setReels] = useState<FirebaseReel[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [uploaderNames, setUploaderNames] = useState<Record<string, string>>({});

  useEffect(() => {
    loadReels();
  }, []);

  const loadReels = async () => {
    try {
      const reelsData = await getAllReels();
      // Shuffle reels randomly (Instagram-like)
      const shuffled = [...reelsData].sort(() => Math.random() - 0.5);
      setReels(shuffled);
      
      // Load uploader names
      const names: Record<string, string> = {};
      for (const reel of shuffled) {
        if (!names[reel.uploaderId]) {
          const uploader = await getUser(reel.uploaderId);
          names[reel.uploaderId] = uploader?.name || uploader?.email?.split('@')[0] || 'Unknown';
        }
      }
      setUploaderNames(names);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load reels",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    const scrollTop = container.scrollTop;
    const itemHeight = container.clientHeight;
    const newIndex = Math.round(scrollTop / itemHeight);
    
    if (newIndex !== currentIndex && newIndex >= 0 && newIndex < reels.length) {
      setCurrentIndex(newIndex);
    }
  };

  if (loading) {
    return (
      <AuthenticatedLayout>
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-lg text-white">Loading reels...</div>
      </div>
      </AuthenticatedLayout>
    );
  }

  if (reels.length === 0) {
    return (
      <AuthenticatedLayout>
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center text-white">
          <h2 className="text-xl mb-2">No Reels Available</h2>
          <p className="text-gray-400">Check back later for new content</p>
        </div>
      </div>
      </AuthenticatedLayout>
    );
  }

  return (
    <AuthenticatedLayout>
    <div 
      className="h-screen overflow-y-scroll snap-y snap-mandatory bg-black"
      onScroll={handleScroll}
      data-testid="page-reels"
    >
      {reels.map((reel, index) => (
        <div
          key={reel.id}
          className="h-screen snap-start relative flex items-center justify-center"
          data-testid={`reel-${reel.id}`}
        >
          <video
            src={reel.videoURL}
            className="h-full w-full object-contain"
            loop
            autoPlay={index === currentIndex}
            muted
            playsInline
            onClick={(e) => {
              const video = e.currentTarget;
              if (video.paused) {
                video.play();
              } else {
                video.pause();
              }
            }}
            data-testid={`video-${reel.id}`}
          />
          
          <div className="absolute bottom-20 left-0 right-0 px-4 pb-4">
            <div className="flex items-end justify-between">
              <div className="flex-1">
                <p className="text-white font-semibold mb-1" data-testid={`uploader-${reel.id}`}>
                  {uploaderNames[reel.uploaderId] || 'Loading...'}
                </p>
                {reel.caption && (
                  <p className="text-white text-sm" data-testid={`caption-${reel.id}`}>
                    {reel.caption}
                  </p>
                )}
              </div>
              
              <div className="flex flex-col gap-4 ml-4">
                <button className="flex flex-col items-center text-white" data-testid={`button-like-${reel.id}`}>
                  <Heart className="w-7 h-7 mb-1" />
                  <span className="text-xs">0</span>
                </button>
                <button className="flex flex-col items-center text-white" data-testid={`button-comment-${reel.id}`}>
                  <MessageCircle className="w-7 h-7 mb-1" />
                  <span className="text-xs">0</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
    </AuthenticatedLayout>
  );
}
