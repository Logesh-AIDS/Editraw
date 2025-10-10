import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { updateUser } from "@/lib/firebaseUsers";
import { useMutation } from "@tanstack/react-query";
import { getCurrentUser } from "@/lib/firebaseAuth";
import { auth } from "@/lib/firebase";

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
  onProfileUpdated?: () => void;
}

const EDITOR_TYPES = [
  { value: "cinematic", label: "Cinematic" },
  { value: "reels", label: "Reels" },
  { value: "vlog", label: "Vlog" },
  { value: "wedding", label: "Wedding" },
  { value: "corporate", label: "Corporate" },
  { value: "short-form", label: "Short Form" },
  { value: "documentary", label: "Documentary" },
  { value: "music-video", label: "Music Video" },
];

export function EditProfileModal({ isOpen, onClose, user, onProfileUpdated }: EditProfileModalProps) {
  const { toast } = useToast();
  const isEditor = user?.role === 'editor';
  const isClient = user?.role === 'client';
  
  // Client fields
  const [anonymousName, setAnonymousName] = useState(user?.anonymousName || "");
  const [clientBio, setClientBio] = useState(user?.clientProfile?.editPreferences || "");
  const [editorTypeNeeded, setEditorTypeNeeded] = useState(user?.clientProfile?.editorTypeNeeded || "");
  
  // Editor fields
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [title, setTitle] = useState(user?.editorProfile?.title || "");
  const [bio, setBio] = useState(user?.editorProfile?.bio || "");
  const [specialties, setSpecialties] = useState(
    user?.editorProfile?.specialties?.join(", ") || ""
  );

  // Use React Query mutation for profile updates
  const updateProfileMutation = useMutation({
    mutationFn: async (updates: any) => {
      await updateUser(user.uid, updates);
      
      // Fetch the updated user data from Firebase
      if (auth?.currentUser) {
        const updatedUser = await getCurrentUser(auth.currentUser);
        return updatedUser;
      }
      return null;
    },
    onSuccess: (updatedUser) => {
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });

      // Trigger a refresh in the parent component if callback provided
      if (onProfileUpdated) {
        onProfileUpdated();
      }

      // Small delay to allow Firebase to sync, then close modal
      setTimeout(() => {
        onClose();
      }, 300);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    let updates: any = {};

    if (isClient) {
      // Client profile update
      updates = {
        anonymousName,
        clientProfile: {
          ...user?.clientProfile,
          editPreferences: clientBio,
          editorTypeNeeded,
        }
      };
    } else if (isEditor) {
      // Editor profile update
      const specialtiesArray = specialties
        .split(",")
        .map((s: string) => s.trim())
        .filter((s: string) => s.length > 0);

      updates = {
        firstName,
        lastName,
        editorProfile: {
          ...user?.editorProfile,
          bio,
          specialties: specialtiesArray,
          title,
        }
      };
    }

    updateProfileMutation.mutate(updates);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#262626] border-[#363636] text-white max-w-md" data-testid="dialog-edit-profile">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {isClient ? "Edit Client Profile" : "Edit Editor Profile"}
          </DialogTitle>
          <DialogDescription>
            Update your profile information below
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          {isClient && (
            <>
              <div className="space-y-2">
                <Label htmlFor="anonymousName" className="text-gray-300">
                  Anonymous Username
                </Label>
                <Input
                  id="anonymousName"
                  value={anonymousName}
                  onChange={(e) => setAnonymousName(e.target.value)}
                  placeholder="e.g. Client#1234"
                  className="bg-[#363636] border-[#404040] text-white"
                  data-testid="input-anonymous-name"
                />
                <p className="text-xs text-gray-400">
                  This is your public identity. Your real details are private.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="clientBio" className="text-gray-300">
                  Bio (Optional)
                </Label>
                <Textarea
                  id="clientBio"
                  value={clientBio}
                  onChange={(e) => setClientBio(e.target.value)}
                  placeholder="Brief description about your editing needs..."
                  className="bg-[#363636] border-[#404040] text-white min-h-[80px]"
                  data-testid="input-client-bio"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="editorType" className="text-gray-300">
                  Editor Type Needed
                </Label>
                <Select value={editorTypeNeeded} onValueChange={setEditorTypeNeeded}>
                  <SelectTrigger 
                    className="bg-[#363636] border-[#404040] text-white"
                    data-testid="select-editor-type"
                  >
                    <SelectValue placeholder="Select editor type" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#363636] border-[#404040]">
                    {EDITOR_TYPES.map((type) => (
                      <SelectItem 
                        key={type.value} 
                        value={type.value}
                        className="text-white focus:bg-[#404040] focus:text-white"
                      >
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}

          {isEditor && (
            <>
              <div className="space-y-2">
                <Label htmlFor="firstName" className="text-gray-300">First Name</Label>
                <Input
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Your first name"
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
                  placeholder="Your last name"
                  className="bg-[#363636] border-[#404040] text-white"
                  data-testid="input-lastname"
                />
              </div>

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
                  placeholder="Tell us about your experience and skills..."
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
              disabled={updateProfileMutation.isPending}
              className={`flex-1 ${isClient ? 'bg-purple-600 hover:bg-purple-700' : 'bg-primary hover:bg-primary/90'} text-white`}
              data-testid="button-save"
            >
              {updateProfileMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
