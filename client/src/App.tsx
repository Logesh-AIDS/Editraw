import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import { WebSocketProvider } from "@/components/websocket-provider";
import { AuthenticatedLayout } from "@/components/authenticated-layout";
import { RegistrationModal } from "@/components/registration-modal";
import { useState, useEffect } from "react";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import Home from "@/pages/home";
import Groups from "@/pages/groups";
import GroupInfo from "@/pages/group-info";
import Reels from "@/pages/reels";
import Profile from "@/pages/profile";
import { ClientSignupForm } from "@/components/client-signup-form";
import { EditorSignupForm } from "@/components/editor-signup-form";

function Router() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [showRegistration, setShowRegistration] = useState(false);
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated && user && !(user as any).role) {
      setShowRegistration(true);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    const publicRoutes = ["/", "/login", "/signup", "/signup/client", "/signup/editor"];
    const currentPath = window.location.pathname;
    if (!isLoading && !isAuthenticated && !publicRoutes.includes(currentPath)) {
      setLocation("/");
    }
  }, [isLoading, isAuthenticated, setLocation]);

  return (
    <>
      <Switch>
        {isLoading || !isAuthenticated ? (
          <>
            <Route path="/" component={Landing} />
            <Route path="/login" component={Login} />
            <Route path="/signup" component={Signup} />
            <Route path="/signup/client" component={ClientSignupForm} />
            <Route path="/signup/editor" component={EditorSignupForm} />
          </>
        ) : (
          <AuthenticatedLayout>
            <Route path="/" component={Home} />
            <Route path="/groups/:groupId" component={Groups} />
            <Route path="/groups/:groupId/info" component={GroupInfo} />
            <Route path="/reels" component={Reels} />
            <Route path="/profile" component={Profile} />
          </AuthenticatedLayout>
        )}
        <Route component={NotFound} />
      </Switch>
      
      {isAuthenticated && (
        <RegistrationModal 
          isOpen={showRegistration} 
          onClose={() => setShowRegistration(false)} 
        />
      )}
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WebSocketProvider>
          <Toaster />
          <Router />
        </WebSocketProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
