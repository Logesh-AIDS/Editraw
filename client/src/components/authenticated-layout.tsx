import { BottomNav } from "./bottom-nav";

interface AuthenticatedLayoutProps {
  children: React.ReactNode;
}

export function AuthenticatedLayout({ children }: AuthenticatedLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col pb-16" data-testid="authenticated-layout">
      <div className="flex-1">
        {children}
      </div>
      <BottomNav />
    </div>
  );
}
