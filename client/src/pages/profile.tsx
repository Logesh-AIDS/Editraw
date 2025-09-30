import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Profile() {
  const { user } = useAuth();

  if (!user) {
    return <div>Loading...</div>;
  }

  return (
    <div className="min-h-screen bg-background p-6" data-testid="page-profile">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8" data-testid="heading-profile">Profile</h1>
        
        <div className="grid md:grid-cols-2 gap-6">
          <Card data-testid="card-basic-info">
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground">Name</label>
                <p className="text-lg" data-testid="text-name">
                  {(user as any).firstName} {(user as any).lastName}
                </p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Email</label>
                <p data-testid="text-email">{(user as any).email}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground">Role</label>
                <p className="capitalize" data-testid="text-role">{(user as any).role}</p>
              </div>
            </CardContent>
          </Card>

          {(user as any).role === 'editor' && (user as any).editorProfile && (
            <Card data-testid="card-editor-profile">
              <CardHeader>
                <CardTitle>Editor Profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Title</label>
                  <p data-testid="text-title">{(user as any).editorProfile.title || "Not set"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Bio</label>
                  <p data-testid="text-bio">{(user as any).editorProfile.bio || "Not set"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Rating</label>
                  <p data-testid="text-rating">
                    {(user as any).editorProfile.rating || "0"} ⭐ ({(user as any).editorProfile.totalProjects || 0} projects)
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="mt-8">
          <Button 
            onClick={() => window.location.href = "/api/logout"}
            variant="outline"
            data-testid="button-logout"
          >
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}
