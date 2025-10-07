import { useEffect, useState, useRef } from "react";
import { Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Upload, Video, Trash2, ArrowLeft } from "lucide-react";
import { FirebaseReel } from "@/types/firebase";
import { getAllReels, uploadReel, deleteReel } from "@/lib/firebaseReels";
import { format } from "date-fns";
import { AuthenticatedLayout } from "@/components/authenticated-layout";

export default function Reels() {
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const [reels, setReels] = useState<FirebaseReel[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadReels();
  }, []);

  const loadReels = async () => {
    try {
      const reelsData = await getAllReels();
      setReels(reelsData);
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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        setSelectedFile(file);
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
      await uploadReel(
        selectedFile,
        user.uid,
        "", // No specific group for global reels
        caption,
        (progress) => setUploadProgress(progress)
      );

      toast({
        title: "Success",
        description: "Reel uploaded successfully",
      });

      setUploadModalOpen(false);
      setSelectedFile(null);
      setCaption("");
      setUploadProgress(0);
      loadReels();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to upload reel",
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
        description: "Reel deleted successfully",
      });
      loadReels();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete reel",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <AuthenticatedLayout>
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading reels...</div>
      </div>
      </AuthenticatedLayout>
    );
  }

  return (
    <AuthenticatedLayout>
    <div className="min-h-screen bg-background" data-testid="page-reels">
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="text-2xl font-bold" data-testid="heading-reels">
              Reels
            </h1>
          </div>
          <Button onClick={() => setUploadModalOpen(true)} data-testid="button-upload">
            <Upload className="w-4 h-4 mr-2" />
            Upload Reel
          </Button>
        </div>

        {/* Reels Grid */}
        {reels.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Video className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h2 className="text-xl font-semibold mb-2">No Reels Yet</h2>
              <p className="text-muted-foreground mb-4">
                Upload your first reel to get started
              </p>
              <Button onClick={() => setUploadModalOpen(true)}>
                <Upload className="w-4 h-4 mr-2" />
                Upload Reel
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {reels.map((reel) => (
              <Card key={reel.id} className="overflow-hidden" data-testid={`card-reel-${reel.id}`}>
                <CardContent className="p-0">
                  <div className="relative aspect-video bg-black">
                    <video
                      src={reel.videoURL}
                      controls
                      className="w-full h-full object-contain"
                      data-testid={`video-${reel.id}`}
                    />
                  </div>
                  <div className="p-4">
                    <p className="text-sm mb-2" data-testid={`caption-${reel.id}`}>
                      {reel.caption || "No caption"}
                    </p>
                    <p className="text-xs text-muted-foreground mb-3">
                      {format(reel.timestamp, "MMM d, yyyy")}
                    </p>
                    {isAdmin && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleDeleteReel(reel.id, reel.videoURL)}
                        data-testid={`button-delete-${reel.id}`}
                      >
                        <Trash2 className="w-3 h-3 mr-2" />
                        Delete
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      <Dialog open={uploadModalOpen} onOpenChange={setUploadModalOpen}>
        <DialogContent className="sm:max-w-[500px]" data-testid="modal-upload-reel">
          <DialogHeader>
            <DialogTitle>Upload Reel</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="video-file">Video File *</Label>
              <Input
                id="video-file"
                type="file"
                accept="video/*"
                ref={fileInputRef}
                onChange={handleFileSelect}
                data-testid="input-video-file"
              />
              {selectedFile && (
                <p className="text-sm text-muted-foreground">
                  Selected: {selectedFile.name}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="caption">Caption</Label>
              <Textarea
                id="caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Add a caption..."
                maxLength={500}
                rows={3}
                data-testid="input-caption"
              />
            </div>
            {uploading && (
              <div className="space-y-2">
                <Label>Upload Progress</Label>
                <Progress value={uploadProgress} data-testid="progress-upload" />
                <p className="text-sm text-center">{Math.round(uploadProgress)}%</p>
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
                }}
                disabled={uploading}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                data-testid="button-upload-submit"
              >
                {uploading ? "Uploading..." : "Upload"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
    </AuthenticatedLayout>
  );
}
