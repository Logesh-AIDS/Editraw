import { useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { uploadReel } from "@/lib/firebaseReels";

interface UploadReelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUploadSuccess?: () => void;
  userId?: string;
  groupId?: string;
}

export function UploadReelModal({ isOpen, onClose, onUploadSuccess, userId = "", groupId = "" }: UploadReelModalProps) {
  const { toast } = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [caption, setCaption] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoPreviewRef = useRef<HTMLVideoElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('video/')) {
        const validFormats = ['video/mp4', 'video/quicktime', 'video/x-m4v'];
        if (!validFormats.includes(file.type)) {
          toast({
            title: "Invalid format",
            description: "Please select an MP4 or MOV file",
            variant: "destructive",
          });
          return;
        }

        if (videoPreviewUrl) {
          URL.revokeObjectURL(videoPreviewUrl);
        }

        setSelectedFile(file);
        
        const url = URL.createObjectURL(file);
        setVideoPreviewUrl(url);
        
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
            URL.revokeObjectURL(url);
            setSelectedFile(null);
            setVideoPreviewUrl(null);
            setVideoDuration(0);
          }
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
    if (!selectedFile || !userId) {
      toast({
        title: "Error",
        description: "User not authenticated or no file selected",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      await uploadReel(
        selectedFile,
        userId,
        groupId,
        caption,
        (progress) => setUploadProgress(progress)
      );

      toast({
        title: "Success",
        description: "Video uploaded successfully",
      });

      handleClose();
      onUploadSuccess?.();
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

  const handleClose = () => {
    setSelectedFile(null);
    setCaption("");
    setUploadProgress(0);
    if (videoPreviewUrl) {
      URL.revokeObjectURL(videoPreviewUrl);
      setVideoPreviewUrl(null);
    }
    setVideoDuration(0);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-[600px]" data-testid="modal-upload-reel">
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
              onClick={handleClose}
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
  );
}
