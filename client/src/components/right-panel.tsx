import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

interface RightPanelProps {
  userRole: string;
  groupId?: string;
}

export function RightPanel({ userRole, groupId }: RightPanelProps) {
  const { toast } = useToast();

  // Mock data for editor profile (would be fetched from API)
  const mockEditor = {
    name: "Sarah Chen",
    title: "Senior Video Editor",
    rating: 4.9,
    reviews: 127,
    completionRate: 89,
    portfolioImages: [
      "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=120&h=120&fit=crop",
      "https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?w=120&h=120&fit=crop",
      "https://images.unsplash.com/photo-1551818255-e6e10975bc17?w=120&h=120&fit=crop",
      "https://images.unsplash.com/photo-1611647832580-377268dba7cb?w=120&h=120&fit=crop",
      "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=120&h=120&fit=crop",
      "https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=120&h=120&fit=crop",
    ]
  };

  // Mock bids data
  const mockBids = [
    {
      id: "1",
      editorName: "Anonymous Editor #1",
      amount: 120,
      deliveryTime: 2,
      pitch: "I specialize in tech content with 3+ years experience...",
      rating: 4.8,
      completionRate: 92
    },
    {
      id: "2", 
      editorName: "Anonymous Editor #2",
      amount: 135,
      deliveryTime: 1.5,
      pitch: "Fast turnaround with premium motion graphics...",
      rating: 4.9,
      completionRate: 95
    }
  ];

  const acceptBidMutation = useMutation({
    mutationFn: async (bidId: string) => {
      await apiRequest("POST", `/api/bids/${bidId}/accept`);
    },
    onSuccess: () => {
      toast({
        title: "Bid Accepted",
        description: "Editor identity revealed and escrow initiated!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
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

  return (
    <aside className="w-96 bg-card border-l border-border flex flex-col" data-testid="right-panel">
      {/* Profile Header */}
      <div className="p-6 border-b border-border">
        <div className="text-center">
          <img 
            src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&h=80&fit=crop&crop=face" 
            alt="Editor Profile" 
            className="w-20 h-20 rounded-full mx-auto mb-4"
            data-testid="img-editor-avatar"
          />
          <h3 className="font-semibold text-lg" data-testid="text-editor-name">
            {mockEditor.name}
          </h3>
          <p className="text-muted-foreground mb-2" data-testid="text-editor-title">
            {mockEditor.title}
          </p>
          <div className="flex items-center justify-center space-x-4 text-sm text-muted-foreground">
            <span data-testid="text-rating">
              <i className="fas fa-star text-yellow-500 mr-1"></i>
              {mockEditor.rating} ({mockEditor.reviews})
            </span>
            <span data-testid="text-completion-rate">
              <i className="fas fa-check-circle text-green-500 mr-1"></i>
              {mockEditor.completionRate}% completion
            </span>
          </div>
        </div>
      </div>

      {/* Portfolio Grid */}
      <div className="p-4 border-b border-border">
        <h4 className="font-medium mb-3" data-testid="heading-portfolio">
          Portfolio Highlights
        </h4>
        <div className="grid grid-cols-3 gap-2" data-testid="portfolio-grid">
          {mockEditor.portfolioImages.map((src, index) => (
            <div key={index} className="aspect-square rounded-md overflow-hidden bg-muted">
              <img 
                src={src} 
                alt={`Portfolio item ${index + 1}`} 
                className="w-full h-full object-cover"
                data-testid={`portfolio-item-${index}`}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Active Bids */}
      {userRole === "client" && (
        <div className="flex-1 overflow-y-auto p-4">
          <h4 className="font-medium mb-3" data-testid="heading-active-bids">
            Active Bids ({mockBids.length})
          </h4>
          <div className="space-y-3">
            {mockBids.map((bid) => (
              <div key={bid.id} className="bg-muted/50 rounded-lg p-4 border border-border" data-testid={`bid-${bid.id}`}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                      <i className="fas fa-user-ninja text-xs"></i>
                    </div>
                    <span className="font-medium text-sm" data-testid="text-bid-editor">
                      {bid.editorName}
                    </span>
                  </div>
                  <span className="text-sm font-semibold text-green-600" data-testid="text-bid-amount">
                    ${bid.amount}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-2" data-testid="text-bid-details">
                  {bid.deliveryTime} days delivery • "{bid.pitch}"
                </p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                    <span data-testid="text-bid-rating">
                      <i className="fas fa-star text-yellow-500 mr-1"></i>
                      {bid.rating}
                    </span>
                    <span data-testid="text-bid-completion">
                      <i className="fas fa-check-circle text-green-500 mr-1"></i>
                      {bid.completionRate}%
                    </span>
                  </div>
                  <Button 
                    size="sm"
                    onClick={() => acceptBidMutation.mutate(bid.id)}
                    disabled={acceptBidMutation.isPending}
                    data-testid={`button-accept-bid-${bid.id}`}
                  >
                    {acceptBidMutation.isPending ? "Accepting..." : "Accept"}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Escrow Status */}
      <div className="p-4 border-t border-border bg-muted/30">
        <h4 className="font-medium mb-3" data-testid="heading-escrow">
          Escrow Status
        </h4>
        <div className="bg-card rounded-lg p-4 space-y-3" data-testid="escrow-details">
          <div className="flex items-center justify-between">
            <span className="text-sm">Project Budget</span>
            <span className="font-semibold" data-testid="text-project-budget">$150.00</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">Platform Fee (5%)</span>
            <span className="text-sm" data-testid="text-platform-fee">$7.50</span>
          </div>
          <div className="border-t border-border pt-2">
            <div className="flex items-center justify-between">
              <span className="font-medium">Total in Escrow</span>
              <span className="font-semibold text-green-600" data-testid="text-total-escrow">$157.50</span>
            </div>
          </div>
          <div className="flex items-center justify-center p-3 bg-green-500/10 rounded-md">
            <i className="fas fa-shield-alt text-green-500 mr-2"></i>
            <span className="text-sm font-medium text-green-700" data-testid="text-escrow-status">
              Funds Secured
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}
