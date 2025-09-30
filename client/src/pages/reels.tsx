import { Film } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function Reels() {
  return (
    <div className="min-h-screen bg-background" data-testid="page-reels">
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        <h1 className="text-2xl font-bold mb-6" data-testid="heading-reels">
          Reels
        </h1>

        <Card>
          <CardContent className="p-12 text-center">
            <Film className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h2 className="text-xl font-semibold mb-2" data-testid="text-coming-soon">
              Coming Soon
            </h2>
            <p className="text-muted-foreground" data-testid="text-description">
              Video reels and editor portfolios will be available here soon.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
