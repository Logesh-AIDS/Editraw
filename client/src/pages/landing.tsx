import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { UserTypeModal } from "@/components/user-type-modal";
import { useLocation } from "wouter";

export default function Landing() {
  const [showUserTypeModal, setShowUserTypeModal] = useState(false);
  const [, setLocation] = useLocation();

  const handleUserTypeSelect = (type: "client" | "editor") => {
    setShowUserTypeModal(false);
    setLocation(type === "client" ? "/signup/client" : "/signup/editor");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="text-6xl font-bold text-primary mb-4" data-testid="heading-title">
            EditRaw
          </h1>
          <p className="text-2xl text-muted-foreground mb-8" data-testid="text-subtitle">
            Connect. Create. Collaborate.
          </p>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8" data-testid="text-description">
            An anonymous marketplace platform connecting video editors with clients through 
            group-based project bidding and secure escrow payments.
          </p>
          
          <div className="flex gap-4 justify-center">
            <Button 
              size="lg"
              onClick={() => setLocation("/login")}
              data-testid="button-login"
            >
              Sign In
            </Button>
            <Button 
              variant="outline" 
              size="lg"
              onClick={() => setShowUserTypeModal(true)}
              data-testid="button-register"
            >
              Get Started
            </Button>
          </div>
        </div>

        <UserTypeModal
          isOpen={showUserTypeModal}
          onClose={() => setShowUserTypeModal(false)}
          onSelectType={handleUserTypeSelect}
        />

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          <Card data-testid="card-feature-anonymous">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-user-secret text-2xl text-primary"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2">Anonymous Bidding</h3>
              <p className="text-muted-foreground">
                Editors bid anonymously on projects, ensuring fair competition based on merit alone.
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-feature-escrow">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-shield-alt text-2xl text-secondary"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2">Secure Escrow</h3>
              <p className="text-muted-foreground">
                Your funds are protected with our secure escrow system until project completion.
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-feature-groups">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-users text-2xl text-accent"></i>
              </div>
              <h3 className="text-xl font-semibold mb-2">Price Categories</h3>
              <p className="text-muted-foreground">
                Find the right talent in budget-specific groups from $50 to enterprise level.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* How it works */}
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12" data-testid="heading-how-it-works">
            How It Works
          </h2>
          
          <div className="space-y-8">
            <div className="flex items-start gap-6" data-testid="step-post-project">
              <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-bold text-lg">
                1
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Post Your Project</h3>
                <p className="text-muted-foreground">
                  Clients post projects in price-specific groups with detailed requirements and budget.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-6" data-testid="step-anonymous-bids">
              <div className="w-12 h-12 bg-secondary rounded-full flex items-center justify-center text-secondary-foreground font-bold text-lg">
                2
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Receive Anonymous Bids</h3>
                <p className="text-muted-foreground">
                  Editors submit anonymous bids with pricing, timeline, and project approach.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-6" data-testid="step-reveal-editor">
              <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center text-accent-foreground font-bold text-lg">
                3
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Accept & Reveal</h3>
                <p className="text-muted-foreground">
                  Accept a bid to reveal the editor's identity and initiate secure escrow payment.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-6" data-testid="step-collaborate">
              <div className="w-12 h-12 bg-destructive rounded-full flex items-center justify-center text-destructive-foreground font-bold text-lg">
                4
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Collaborate & Complete</h3>
                <p className="text-muted-foreground">
                  Work together to complete the project with funds released upon satisfaction.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
