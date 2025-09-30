import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BidModal } from "./bid-modal";
import { BidListModal } from "./bid-list-modal";
import { useAuth } from "@/hooks/useAuth";

interface ProjectPostProps {
  project: any;
  userRole: string;
}

export function ProjectPost({ project, userRole }: ProjectPostProps) {
  const { user } = useAuth();
  const [showBidModal, setShowBidModal] = useState(false);
  const [showBidListModal, setShowBidListModal] = useState(false);
  
  // Check if current user is the project owner
  const isProjectOwner = user && (user as any).id === project.clientId;

  return (
    <>
      <div className="bg-gradient-to-r from-primary/10 to-secondary/10 border-2 border-primary/20 rounded-lg p-6 animate-fade-in" data-testid={`project-post-${project.id}`}>
        <div className="flex items-start space-x-4">
          <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-semibold">
            {project.client?.firstName?.[0] || "C"}
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <span className="font-semibold" data-testid="text-client-name">
                  {project.client?.firstName} {project.client?.lastName}
                </span>
                <Badge variant="default" data-testid="badge-client">CLIENT</Badge>
                <span className="text-sm text-muted-foreground" data-testid="text-time-ago">
                  {formatDistanceToNow(new Date(project.createdAt), { addSuffix: true })}
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-green-600" data-testid="text-budget">
                  ${project.budget} budget
                </span>
                <span className="text-sm text-muted-foreground">•</span>
                <span className="text-sm text-muted-foreground" data-testid="text-deadline">
                  {formatDistanceToNow(new Date(project.deadline))} deadline
                </span>
              </div>
            </div>
            
            <h3 className="font-semibold text-lg mb-2" data-testid="text-title">
              {project.title}
            </h3>
            <p className="text-muted-foreground mb-4" data-testid="text-description">
              {project.description}
            </p>
            
            {project.tags && project.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4" data-testid="tags-container">
                {project.tags.map((tag: string, index: number) => (
                  <Badge key={index} variant="secondary" data-testid={`tag-${index}`}>
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
            
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                <span data-testid="text-views">
                  <i className="fas fa-eye mr-1"></i>47 views
                </span>
                <span data-testid="text-bids">
                  <i className="fas fa-hand-paper mr-1"></i>12 bids
                </span>
                <span data-testid="text-saved">
                  <i className="fas fa-bookmark mr-1"></i>8 saved
                </span>
              </div>
              <div className="flex items-center space-x-2">
                {userRole === "client" && isProjectOwner ? (
                  <Button 
                    variant="outline"
                    onClick={() => setShowBidListModal(true)}
                    data-testid="button-view-bids"
                  >
                    <i className="fas fa-list mr-2"></i>View Bids
                  </Button>
                ) : null}
                {userRole === "editor" ? (
                  <Button 
                    onClick={() => setShowBidModal(true)}
                    data-testid="button-place-bid"
                  >
                    <i className="fas fa-hand-paper mr-2"></i>Place Bid
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      <BidModal 
        isOpen={showBidModal}
        onClose={() => setShowBidModal(false)}
        project={project}
      />

      <BidListModal
        isOpen={showBidListModal}
        onClose={() => setShowBidListModal(false)}
        project={project}
      />
    </>
  );
}
