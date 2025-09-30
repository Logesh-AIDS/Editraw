import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";

interface BidModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: any;
}

export function BidModal({ isOpen, onClose, project }: BidModalProps) {
  const [bidData, setBidData] = useState({
    amount: "",
    deliveryTime: "3",
    pitch: "",
  });
  const { toast } = useToast();

  const bidMutation = useMutation({
    mutationFn: async (data: any) => {
      await apiRequest("POST", `/api/projects/${project.id}/bids`, data);
    },
    onSuccess: () => {
      toast({
        title: "Bid Submitted",
        description: "Your bid has been submitted successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/projects", project.id, "bids"] });
      onClose();
      setBidData({ amount: "", deliveryTime: "3", pitch: "" });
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
        description: "Failed to submit bid. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!bidData.amount || !bidData.pitch) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    bidMutation.mutate({
      amount: bidData.amount,
      deliveryTime: parseInt(bidData.deliveryTime),
      pitch: bidData.pitch,
    });
  };

  const bidAmount = parseFloat(bidData.amount) || 0;
  const platformFee = bidAmount * 0.08; // 8% platform fee
  const youReceive = bidAmount - platformFee;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md" data-testid="modal-bid">
        <DialogHeader>
          <DialogTitle>Place Your Bid</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="amount">Your Bid Amount</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">$</span>
              <Input
                id="amount"
                type="number"
                className="pl-8"
                placeholder="120"
                value={bidData.amount}
                onChange={(e) => setBidData({ ...bidData, amount: e.target.value })}
                data-testid="input-amount"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Budget range: ${project?.budget || "0"}
            </p>
          </div>

          <div>
            <Label htmlFor="delivery">Delivery Time</Label>
            <Select 
              value={bidData.deliveryTime} 
              onValueChange={(value) => setBidData({ ...bidData, deliveryTime: value })}
            >
              <SelectTrigger data-testid="select-delivery">
                <SelectValue placeholder="Select delivery time" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 day</SelectItem>
                <SelectItem value="2">2 days</SelectItem>
                <SelectItem value="3">3 days</SelectItem>
                <SelectItem value="5">5 days</SelectItem>
                <SelectItem value="7">1 week</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="pitch">Your Pitch</Label>
            <Textarea
              id="pitch"
              placeholder="Explain why you're the right editor for this project..."
              value={bidData.pitch}
              onChange={(e) => setBidData({ ...bidData, pitch: e.target.value })}
              className="h-24"
              maxLength={200}
              data-testid="textarea-pitch"
            />
            <p className="text-xs text-muted-foreground mt-1">
              {bidData.pitch.length}/200 characters
            </p>
          </div>

          {bidAmount > 0 && (
            <div className="border-t border-border pt-4" data-testid="bid-breakdown">
              <div className="flex items-center justify-between text-sm mb-2">
                <span>Your bid:</span>
                <span className="font-semibold">${bidAmount.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between text-sm mb-2">
                <span>Platform fee (8%):</span>
                <span>${platformFee.toFixed(2)}</span>
              </div>
              <div className="flex items-center justify-between font-semibold border-t border-border pt-2">
                <span>You'll receive:</span>
                <span className="text-green-600">${youReceive.toFixed(2)}</span>
              </div>
            </div>
          )}

          <div className="flex space-x-3">
            <Button 
              type="button"
              variant="outline" 
              className="flex-1"
              onClick={onClose}
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="flex-1"
              disabled={bidMutation.isPending}
              data-testid="button-submit-bid"
            >
              {bidMutation.isPending ? "Submitting..." : "Submit Bid"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
