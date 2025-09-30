import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { EscrowModal } from "./escrow-modal";

interface BidListModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: any;
}

export function BidListModal({ isOpen, onClose, project }: BidListModalProps) {
  const { toast } = useToast();
  const [selectedBid, setSelectedBid] = useState<any>(null);
  const [showEscrowModal, setShowEscrowModal] = useState(false);

  // Fetch all bids for this project
  const { data: bids = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/projects", project?.id, "bids"],
    enabled: !!project?.id && isOpen,
    retry: false,
  });

  // Accept bid mutation
  const acceptBidMutation = useMutation({
    mutationFn: async (bidId: string) => {
      const response = await apiRequest("POST", `/api/bids/${bidId}/accept`, {});
      return response.json();
    },
    onSuccess: (data, bidId) => {
      toast({
        title: "Bid Accepted",
        description: "The bid has been accepted successfully!",
      });
      
      // Find the accepted bid
      const acceptedBid = bids.find(b => b.id === bidId);
      setSelectedBid(acceptedBid);
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ["/api/projects", project.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects", project.id, "bids"] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups", project.groupId, "projects"] });
      
      // Show escrow modal
      setShowEscrowModal(true);
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to accept bid. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleAcceptBid = (bid: any) => {
    acceptBidMutation.mutate(bid.id);
  };

  const handleEscrowComplete = () => {
    setShowEscrowModal(false);
    onClose();
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto" data-testid="modal-bid-list">
          <DialogHeader>
            <DialogTitle>Bids for "{project?.title}"</DialogTitle>
            <DialogDescription>
              Review and select the best editor for your project
            </DialogDescription>
          </DialogHeader>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="border rounded-lg p-4">
                  <Skeleton className="h-6 w-32 mb-2" />
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ))}
            </div>
          ) : bids.length === 0 ? (
            <div className="text-center py-12" data-testid="empty-bids">
              <i className="fas fa-inbox text-5xl text-muted-foreground mb-4"></i>
              <h3 className="text-lg font-semibold mb-2">No Bids Yet</h3>
              <p className="text-muted-foreground">
                Your project hasn't received any bids yet. Check back soon!
              </p>
            </div>
          ) : (
            <div className="space-y-4" data-testid="bids-list">
              {bids.map((bid: any, index: number) => (
                <div
                  key={bid.id}
                  className="border border-border rounded-lg p-5 hover:border-primary/50 transition-colors"
                  data-testid={`bid-card-${bid.id}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-12 h-12 bg-gradient-to-br from-primary/20 to-secondary/20 rounded-full flex items-center justify-center">
                        <i className="fas fa-user-ninja text-lg text-primary"></i>
                      </div>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold" data-testid={`text-editor-name-${bid.id}`}>
                            Editor #{bid.shroudId}
                          </span>
                          <Badge variant="outline" data-testid={`badge-editor-${bid.id}`}>
                            Anonymous
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground" data-testid={`text-editor-stats-${bid.id}`}>
                          Rating: 4.8 ⭐ • 23 projects completed
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-green-600" data-testid={`text-bid-amount-${bid.id}`}>
                        ${bid.amount}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {bid.deliveryTime} day{bid.deliveryTime > 1 ? 's' : ''} delivery
                      </p>
                    </div>
                  </div>

                  <div className="mb-4">
                    <h4 className="font-medium mb-2">Proposal:</h4>
                    <p className="text-sm text-muted-foreground" data-testid={`text-bid-pitch-${bid.id}`}>
                      {bid.pitch}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-border">
                    <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                      <span data-testid={`text-bid-time-${bid.id}`}>
                        <i className="fas fa-clock mr-1"></i>
                        {bid.deliveryTime} days
                      </span>
                      <span data-testid={`text-bid-experience-${bid.id}`}>
                        <i className="fas fa-award mr-1"></i>
                        Experienced
                      </span>
                    </div>
                    
                    {bid.status === "accepted" ? (
                      <Badge variant="default" data-testid={`badge-accepted-${bid.id}`}>
                        <i className="fas fa-check mr-1"></i>Accepted
                      </Badge>
                    ) : bid.status === "rejected" ? (
                      <Badge variant="destructive" data-testid={`badge-rejected-${bid.id}`}>
                        Rejected
                      </Badge>
                    ) : (
                      <Button
                        onClick={() => handleAcceptBid(bid)}
                        disabled={acceptBidMutation.isPending}
                        data-testid={`button-accept-bid-${bid.id}`}
                      >
                        {acceptBidMutation.isPending ? (
                          <>
                            <i className="fas fa-spinner fa-spin mr-2"></i>Accepting...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-check mr-2"></i>Accept Bid
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end pt-4 border-t border-border">
            <Button 
              variant="outline" 
              onClick={onClose}
              data-testid="button-close"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Escrow Modal */}
      {selectedBid && (
        <EscrowModal
          isOpen={showEscrowModal}
          onClose={handleEscrowComplete}
          project={project}
          bid={selectedBid}
        />
      )}
    </>
  );
}
