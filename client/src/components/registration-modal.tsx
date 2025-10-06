import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RegistrationModal({ isOpen, onClose }: RegistrationModalProps) {
  const [selectedRole, setSelectedRole] = useState<"client" | "editor" | null>(null);
  const [commonData, setCommonData] = useState({
    anonymousName: "",
    phone: "",
    instagram: "",
  });
  const [clientData, setClientData] = useState({
    editPreferences: "",
  });
  const [editorData, setEditorData] = useState({
    title: "",
    bio: "",
    specialties: "",
  });
  const { toast } = useToast();

  const setupMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", "/api/users/setup", data);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Profile setup complete!",
      });
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to setup profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;

    const payload: any = { 
      role: selectedRole,
      anonymousName: commonData.anonymousName,
      phone: commonData.phone,
      instagram: commonData.instagram,
    };

    if (selectedRole === "client") {
      payload.clientProfile = {
        editPreferences: clientData.editPreferences,
      };
    } else if (selectedRole === "editor") {
      payload.editorProfile = {
        title: editorData.title,
        bio: editorData.bio,
        specialties: editorData.specialties.split(',').map(s => s.trim()).filter(Boolean),
      };
    }

    setupMutation.mutate(payload);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md" data-testid="modal-registration">
        <DialogHeader>
          <DialogTitle className="text-center">Join EditRaw</DialogTitle>
          <p className="text-center text-muted-foreground">Choose your role to get started</p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Role Selection */}
          <div className="grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setSelectedRole("client")}
              className={`p-6 border-2 rounded-lg transition-colors group ${
                selectedRole === "client" 
                  ? "border-primary bg-primary/5" 
                  : "border-border hover:border-primary/50"
              }`}
              data-testid="button-role-client"
            >
              <div className="text-center">
                <i className={`fas fa-briefcase text-3xl mb-3 ${
                  selectedRole === "client" ? "text-primary" : "text-muted-foreground group-hover:text-primary"
                }`}></i>
                <h3 className="font-semibold mb-2">I'm a Client</h3>
                <p className="text-sm text-muted-foreground">Looking for video editing services</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRole("editor")}
              className={`p-6 border-2 rounded-lg transition-colors group ${
                selectedRole === "editor" 
                  ? "border-secondary bg-secondary/5" 
                  : "border-border hover:border-secondary/50"
              }`}
              data-testid="button-role-editor"
            >
              <div className="text-center">
                <i className={`fas fa-video text-3xl mb-3 ${
                  selectedRole === "editor" ? "text-secondary" : "text-muted-foreground group-hover:text-secondary"
                }`}></i>
                <h3 className="font-semibold mb-2">I'm an Editor</h3>
                <p className="text-sm text-muted-foreground">Ready to edit videos and earn</p>
              </div>
            </button>
          </div>

          {/* Common Fields for Both Roles */}
          {selectedRole && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <Label htmlFor="anonymousName">Anonymous Name</Label>
                <Input
                  id="anonymousName"
                  placeholder="e.g., CreativeEditor123"
                  value={commonData.anonymousName}
                  onChange={(e) => setCommonData({ ...commonData, anonymousName: e.target.value })}
                  data-testid="input-anonymous-name"
                  required
                />
              </div>

              <div>
                <Label htmlFor="phone">Phone Number (Admin Only)</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="e.g., +1234567890"
                  value={commonData.phone}
                  onChange={(e) => setCommonData({ ...commonData, phone: e.target.value })}
                  data-testid="input-phone"
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">This will only be visible to admins</p>
              </div>

              <div>
                <Label htmlFor="instagram">Instagram Handle (Admin Only)</Label>
                <Input
                  id="instagram"
                  placeholder="e.g., @username"
                  value={commonData.instagram}
                  onChange={(e) => setCommonData({ ...commonData, instagram: e.target.value })}
                  data-testid="input-instagram"
                />
                <p className="text-xs text-muted-foreground mt-1">This will only be visible to admins</p>
              </div>
            </div>
          )}

          {/* Client Additional Fields */}
          {selectedRole === "client" && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <Label htmlFor="editPreferences">What Kind of Edit Are You Looking For?</Label>
                <Textarea
                  id="editPreferences"
                  placeholder="e.g., YouTube vlogs, wedding videos, corporate content..."
                  value={clientData.editPreferences}
                  onChange={(e) => setClientData({ ...clientData, editPreferences: e.target.value })}
                  data-testid="textarea-edit-preferences"
                />
              </div>
            </div>
          )}

          {/* Editor Additional Fields */}
          {selectedRole === "editor" && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <Label htmlFor="title">Professional Title</Label>
                <Input
                  id="title"
                  placeholder="e.g., Senior Video Editor"
                  value={editorData.title}
                  onChange={(e) => setEditorData({ ...editorData, title: e.target.value })}
                  data-testid="input-title"
                />
              </div>
              
              <div>
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  placeholder="Tell clients about your experience and style..."
                  value={editorData.bio}
                  onChange={(e) => setEditorData({ ...editorData, bio: e.target.value })}
                  data-testid="textarea-bio"
                />
              </div>
              
              <div>
                <Label htmlFor="specialties">Specialties (comma-separated)</Label>
                <Input
                  id="specialties"
                  placeholder="e.g., Color Grading, Motion Graphics, YouTube"
                  value={editorData.specialties}
                  onChange={(e) => setEditorData({ ...editorData, specialties: e.target.value })}
                  data-testid="input-specialties"
                />
              </div>
            </div>
          )}

          <Button 
            type="submit" 
            className="w-full" 
            disabled={!selectedRole || setupMutation.isPending}
            data-testid="button-create-account"
          >
            {setupMutation.isPending ? "Creating Account..." : "Continue to Sign In"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <button 
            onClick={() => window.location.href = "/api/login"}
            className="text-primary hover:underline"
            data-testid="link-signin"
          >
            Sign in
          </button>
        </p>
      </DialogContent>
    </Dialog>
  );
}
