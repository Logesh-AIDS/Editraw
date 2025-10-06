import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { User, Video } from "lucide-react";

interface UserTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectType: (type: "client" | "editor") => void;
}

export function UserTypeModal({ isOpen, onClose, onSelectType }: UserTypeModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl" data-testid="dialog-user-type">
        <DialogHeader>
          <DialogTitle className="text-2xl text-center">Choose Your Role</DialogTitle>
          <DialogDescription className="text-center">
            Select how you want to use EditRaw
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid md:grid-cols-2 gap-6 mt-4">
          <Card 
            className="cursor-pointer hover:border-primary transition-all hover:shadow-lg group"
            onClick={() => onSelectType("client")}
            data-testid="card-user-type-client"
          >
            <CardContent className="p-6 text-center space-y-4">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto group-hover:bg-primary/20 transition-colors">
                <User className="w-10 h-10 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">I'm a Client</h3>
              <p className="text-muted-foreground">
                Looking for a professional video editor for my project
              </p>
              <Button 
                className="w-full" 
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectType("client");
                }}
                data-testid="button-select-client"
              >
                Continue as Client
              </Button>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover:border-primary transition-all hover:shadow-lg group"
            onClick={() => onSelectType("editor")}
            data-testid="card-user-type-editor"
          >
            <CardContent className="p-6 text-center space-y-4">
              <div className="w-20 h-20 bg-secondary/10 rounded-full flex items-center justify-center mx-auto group-hover:bg-secondary/20 transition-colors">
                <Video className="w-10 h-10 text-secondary" />
              </div>
              <h3 className="text-xl font-semibold">I'm an Editor</h3>
              <p className="text-muted-foreground">
                Ready to provide professional video editing services
              </p>
              <Button 
                variant="secondary" 
                className="w-full"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectType("editor");
                }}
                data-testid="button-select-editor"
              >
                Continue as Editor
              </Button>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
