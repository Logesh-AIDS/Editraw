import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useWebSocket } from "@/components/websocket-provider";

interface EscrowModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: any;
  bid: any;
}

export function EscrowModal({ isOpen, onClose, project, bid }: EscrowModalProps) {
  const { toast } = useToast();
  const { sendMessage } = useWebSocket();
  const [paymentStep, setPaymentStep] = useState<"confirm" | "processing" | "complete">("confirm");

  const bidAmount = parseFloat(bid?.amount || "0");
  const platformFee = bidAmount * 0.08; // 8% platform fee
  const totalAmount = bidAmount + platformFee;

  // Create escrow payment mutation
  const createEscrowMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/escrow", {
        projectId: project.id,
        bidId: bid.id,
        amount: bidAmount.toString(),
        platformFee: platformFee.toString(),
      });
      return response.json();
    },
    onSuccess: () => {
      setPaymentStep("complete");
      
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ["/api/projects", project.id] });
      queryClient.invalidateQueries({ queryKey: ["/api/groups", project.groupId, "projects"] });
      
      // Send WebSocket notification to editor
      sendMessage({
        type: "bid_accepted",
        groupId: project.groupId,
        projectId: project.id,
        editorId: bid.editorId,
      });
      
      toast({
        title: "Payment Processed",
        description: "Funds have been deposited into escrow. The editor can now begin work.",
      });
    },
    onError: (error) => {
      setPaymentStep("confirm");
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
        title: "Payment Failed",
        description: "Failed to process payment. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleConfirmPayment = () => {
    setPaymentStep("processing");
    // Simulate payment processing delay
    setTimeout(() => {
      createEscrowMutation.mutate();
    }, 1500);
  };

  const handleClose = () => {
    if (paymentStep === "complete") {
      onClose();
      setPaymentStep("confirm");
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={paymentStep === "complete" ? handleClose : undefined}>
      <DialogContent className="max-w-lg" data-testid="modal-escrow">
        <DialogHeader>
          <DialogTitle>
            {paymentStep === "complete" ? "Payment Successful!" : "Escrow Payment"}
          </DialogTitle>
          <DialogDescription>
            {paymentStep === "complete" 
              ? "Your funds have been secured in escrow"
              : "Review and confirm the payment details"
            }
          </DialogDescription>
        </DialogHeader>

        {paymentStep === "confirm" && (
          <div className="space-y-6">
            {/* Project Details */}
            <div>
              <h3 className="font-semibold mb-3">Project Details</h3>
              <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Project:</span>
                  <span className="font-medium" data-testid="text-project-title">{project.title}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Editor:</span>
                  <span className="font-medium" data-testid="text-editor-id">Editor #{bid.shroudId}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Delivery:</span>
                  <span className="font-medium" data-testid="text-delivery-time">{bid.deliveryTime} days</span>
                </div>
              </div>
            </div>

            {/* Payment Breakdown */}
            <div>
              <h3 className="font-semibold mb-3">Payment Breakdown</h3>
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span>Bid Amount:</span>
                  <span className="font-medium" data-testid="text-bid-amount">${bidAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Platform Fee (8%):</span>
                  <span className="font-medium" data-testid="text-platform-fee">${platformFee.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold text-lg">
                  <span>Total to Pay:</span>
                  <span className="text-green-600" data-testid="text-total-amount">${totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Escrow Information */}
            <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <i className="fas fa-shield-alt text-blue-600 dark:text-blue-400 mt-1"></i>
                <div className="flex-1 text-sm">
                  <p className="font-medium text-blue-900 dark:text-blue-100 mb-1">Secure Escrow Protection</p>
                  <p className="text-blue-700 dark:text-blue-300 text-xs">
                    Your funds will be held securely in escrow until you approve the completed work. 
                    The editor will only receive payment after your approval.
                  </p>
                </div>
              </div>
            </div>

            {/* Payment Method (Placeholder) */}
            <div>
              <h3 className="font-semibold mb-3">Payment Method</h3>
              <div className="border border-border rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <i className="fas fa-credit-card text-2xl text-primary"></i>
                  <div className="flex-1">
                    <p className="font-medium">Credit Card</p>
                    <p className="text-sm text-muted-foreground">•••• •••• •••• 4242</p>
                  </div>
                  <Badge variant="outline">Default</Badge>
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                <i className="fas fa-info-circle mr-1"></i>
                Payments are processed securely via Stripe
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex space-x-3 pt-4">
              <Button 
                variant="outline" 
                className="flex-1"
                onClick={onClose}
                data-testid="button-cancel-payment"
              >
                Cancel
              </Button>
              <Button 
                className="flex-1"
                onClick={handleConfirmPayment}
                data-testid="button-confirm-payment"
              >
                <i className="fas fa-lock mr-2"></i>Confirm Payment
              </Button>
            </div>
          </div>
        )}

        {paymentStep === "processing" && (
          <div className="py-12 text-center" data-testid="payment-processing">
            <div className="mb-6">
              <div className="w-16 h-16 bg-primary/10 rounded-full mx-auto flex items-center justify-center">
                <i className="fas fa-spinner fa-spin text-3xl text-primary"></i>
              </div>
            </div>
            <h3 className="text-lg font-semibold mb-2">Processing Payment...</h3>
            <p className="text-muted-foreground">Please wait while we secure your funds in escrow</p>
          </div>
        )}

        {paymentStep === "complete" && (
          <div className="py-12 text-center" data-testid="payment-complete">
            <div className="mb-6">
              <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full mx-auto flex items-center justify-center">
                <i className="fas fa-check text-3xl text-green-600 dark:text-green-400"></i>
              </div>
            </div>
            <h3 className="text-lg font-semibold mb-2">Payment Successful!</h3>
            <p className="text-muted-foreground mb-6">
              ${totalAmount.toFixed(2)} has been deposited into escrow
            </p>
            
            <div className="bg-muted/50 rounded-lg p-4 mb-6 text-left">
              <h4 className="font-medium mb-3">What happens next?</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start space-x-2">
                  <i className="fas fa-check-circle text-green-600 dark:text-green-400 mt-0.5"></i>
                  <span>The editor has been notified and can begin work</span>
                </li>
                <li className="flex items-start space-x-2">
                  <i className="fas fa-shield-alt text-blue-600 dark:text-blue-400 mt-0.5"></i>
                  <span>Your funds are protected in escrow</span>
                </li>
                <li className="flex items-start space-x-2">
                  <i className="fas fa-clock text-orange-600 dark:text-orange-400 mt-0.5"></i>
                  <span>Expected delivery: {bid.deliveryTime} days</span>
                </li>
              </ul>
            </div>

            <Button 
              onClick={handleClose}
              className="w-full"
              data-testid="button-close-success"
            >
              Done
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
