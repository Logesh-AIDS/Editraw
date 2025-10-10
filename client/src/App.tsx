import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useEffect } from "react";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import Home from "@/pages/home";
import Groups from "@/pages/groups";
import GroupInfo from "@/pages/group-info";
import Reels from "@/pages/reels";
import Profile from "@/pages/profile";

function ProtectedRoute({ component: Component, ...rest }: { component: any; path?: string }) {
  const { user, loading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!loading && !user) {
      setLocation('/');
    }
  }, [loading, user, setLocation]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Wrap protected routes with ErrorBoundary
  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        // Optional: Log to external service
        console.error("Protected Route Error:", { error, errorInfo, component: Component.name });
      }}
    >
      <Component {...rest} />
    </ErrorBoundary>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login" component={Login} />
      <Route path="/signup/:type">
        {(params) => <Signup type={params.type} />}
      </Route>
      <Route path="/signup">
        {() => <Signup />}
      </Route>
      <Route path="/home">
        {(params) => <ProtectedRoute component={Home} {...params} />}
      </Route>
      <Route path="/groups/:groupId">
        {(params) => <ProtectedRoute component={Groups} {...params} />}
      </Route>
      <Route path="/groups/:groupId/info">
        {(params) => <ProtectedRoute component={GroupInfo} {...params} />}
      </Route>
      <Route path="/reels">
        {(params) => <ProtectedRoute component={Reels} {...params} />}
      </Route>
      <Route path="/profile">
        {(params) => <ProtectedRoute component={Profile} {...params} />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ErrorBoundary
          onError={(error, errorInfo) => {
            // Global error logging
            console.error("Global App Error:", { error, errorInfo });
            // You can add external logging service here
            // Example: Sentry.captureException(error);
          }}
        >
          <TooltipProvider>
            <Toaster />
            <Router />
          </TooltipProvider>
        </ErrorBoundary>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
