import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { X } from "lucide-react";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
}

export function EditProfileModal({ isOpen, onClose, user }: EditProfileModalProps) {
  const { toast } = useToast();
  const isEditor = user?.role === 'editor';
  
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [title, setTitle] = useState(user?.editorProfile?.title || "");
  const [bio, setBio] = useState(user?.editorProfile?.bio || "");
  const [specialties, setSpecialties] = useState(
    user?.editorProfile?.specialties?.join(", ") || ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const payload: any = {
        firstName,
        lastName,
      };

      if (isEditor) {
        const specialtiesArray = specialties
          .split(",")
          .map((s: string) => s.trim())
          .filter((s: string) => s.length > 0);

        payload.bio = bio;
        payload.specialties = specialtiesArray;
        payload.title = title;
      }

      await apiRequest("POST", "/api/users/update-profile", payload);

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });

      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });

      onClose();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#262626] border-[#363636] text-white max-w-md" data-testid="dialog-edit-profile">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl">Edit Profile</DialogTitle>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white"
              data-testid="button-close-dialog"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="firstName" className="text-gray-300">First Name</Label>
            <Input
              id="firstName"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="bg-[#363636] border-[#404040] text-white"
              data-testid="input-firstname"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="lastName" className="text-gray-300">Last Name</Label>
            <Input
              id="lastName"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="bg-[#363636] border-[#404040] text-white"
              data-testid="input-lastname"
            />
          </div>

          {isEditor && (
            <>
              <div className="space-y-2">
                <Label htmlFor="title" className="text-gray-300">Professional Title</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Senior Video Editor"
                  className="bg-[#363636] border-[#404040] text-white"
                  data-testid="input-title"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio" className="text-gray-300">Bio</Label>
                <Textarea
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell us about yourself..."
                  className="bg-[#363636] border-[#404040] text-white min-h-[100px]"
                  data-testid="input-bio"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="specialties" className="text-gray-300">
                  Specialties (comma separated)
                </Label>
                <Input
                  id="specialties"
                  value={specialties}
                  onChange={(e) => setSpecialties(e.target.value)}
                  placeholder="e.g. Video Editing, Color Grading, Motion Graphics"
                  className="bg-[#363636] border-[#404040] text-white"
                  data-testid="input-specialties"
                />
              </div>
            </>
          )}

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              onClick={onClose}
              variant="ghost"
              className="flex-1 text-white hover:bg-[#363636]"
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 bg-primary hover:bg-primary/90 text-white"
              data-testid="button-save"
            >
              {isSubmitting ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
