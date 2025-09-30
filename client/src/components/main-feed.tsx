import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ProjectPost } from "./project-post";
import { NewProjectModal } from "./new-project-modal";
import { useWebSocket } from "@/components/websocket-provider";
import { queryClient } from "@/lib/queryClient";

interface MainFeedProps {
  userRole: string;
  groupId?: string;
}

export function MainFeed({ userRole, groupId }: MainFeedProps) {
  const [message, setMessage] = useState("");
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const { sendMessage } = useWebSocket();

  // Fetch projects for the current group
  const { data: projects = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/groups", groupId, "projects"],
    enabled: !!groupId,
    retry: false,
  });

  // Fetch messages for the current group
  const { data: messages = [] } = useQuery<any[]>({
    queryKey: ["/api/groups", groupId, "messages"],
    enabled: !!groupId,
    retry: false,
  });

  // Listen for WebSocket events for real-time updates
  useEffect(() => {
    const handleWebSocketMessage = (event: any) => {
      const data = event.detail;
      
      // Handle new project events
      if (data.type === "new_project" && data.groupId === groupId) {
        // Invalidate queries to refresh the feed
        queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "projects"] });
      }
      
      // Handle bid acceptance events
      if (data.type === "bid_accepted" && data.groupId === groupId) {
        queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "projects"] });
      }
    };

    // Add event listener for WebSocket custom events
    if (typeof window !== "undefined") {
      window.addEventListener("websocket-message", handleWebSocketMessage);
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("websocket-message", handleWebSocketMessage);
      }
    };
  }, [groupId]);

  const handleSendMessage = () => {
    if (!message.trim() || !groupId) return;
    
    sendMessage({
      type: "message",
      groupId,
      content: message,
      isAnonymous: userRole === "editor",
    });
    
    setMessage("");
  };

  if (!groupId) {
    return (
      <main className="flex-1 flex items-center justify-center bg-muted/30" data-testid="main-feed-empty">
        <div className="text-center">
          <i className="fas fa-comments text-6xl text-muted-foreground mb-4"></i>
          <h2 className="text-2xl font-semibold mb-2">Select a Group</h2>
          <p className="text-muted-foreground">Choose a price category to view projects and messages</p>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 flex flex-col bg-muted/30" data-testid="main-feed">
      {/* Feed Header */}
      <div className="bg-card border-b border-border p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-lg" data-testid="text-group-name">
              Budget ($50-200)
            </h2>
            <p className="text-sm text-muted-foreground" data-testid="text-group-stats">
              1,200 editors • 23 active projects
            </p>
          </div>
          <div className="flex items-center space-x-2">
            {userRole === "client" && (
              <Button 
                onClick={() => setShowNewProjectModal(true)}
                size="sm" 
                data-testid="button-new-project"
              >
                <i className="fas fa-plus mr-1"></i>New Project
              </Button>
            )}
            <Button variant="outline" size="sm" data-testid="button-search">
              <i className="fas fa-search mr-1"></i>Search
            </Button>
            <Button variant="outline" size="sm" data-testid="button-filter">
              <i className="fas fa-filter mr-1"></i>Filter
            </Button>
          </div>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4" data-testid="messages-feed">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : (
          <>
            {/* Project Posts */}
            {projects.map((project: any) => (
              <ProjectPost 
                key={project.id} 
                project={project} 
                userRole={userRole}
              />
            ))}

            {/* Regular Messages */}
            {messages.map((msg: any) => (
              <div key={msg.id} className="bg-card rounded-lg p-4" data-testid={`message-${msg.id}`}>
                <div className="flex items-start space-x-3">
                  <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center text-muted-foreground">
                    {msg.isAnonymous ? (
                      <i className="fas fa-user-ninja"></i>
                    ) : (
                      <span className="text-sm">{msg.sender?.firstName?.[0] || "U"}</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className="font-medium text-muted-foreground" data-testid="text-sender-name">
                        {msg.isAnonymous ? "Anonymous Editor" : `${msg.sender?.firstName} ${msg.sender?.lastName}`}
                      </span>
                      <span className="text-xs text-muted-foreground" data-testid="text-message-time">
                        5 minutes ago
                      </span>
                    </div>
                    <p className="text-sm" data-testid="text-message-content">{msg.content}</p>
                  </div>
                </div>
              </div>
            ))}

            {/* Empty State */}
            {projects.length === 0 && messages.length === 0 && (
              <div className="text-center py-8" data-testid="empty-state">
                <i className="fas fa-inbox text-4xl text-muted-foreground mb-4"></i>
                <h3 className="text-lg font-semibold mb-2">No messages yet</h3>
                <p className="text-muted-foreground">
                  {userRole === "client" 
                    ? "Post your first project to get started!" 
                    : "Check back later for new projects and messages."
                  }
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Message Input */}
      <div className="bg-card border-t border-border p-4">
        <div className="flex items-center space-x-3">
          <Input
            type="text"
            placeholder="Type a message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
            className="flex-1"
            data-testid="input-message"
          />
          <button className="p-2 text-muted-foreground hover:text-foreground transition-colors" data-testid="button-attach">
            <i className="fas fa-paperclip"></i>
          </button>
          <Button onClick={handleSendMessage} data-testid="button-send">
            <i className="fas fa-paper-plane"></i>
          </Button>
        </div>
      </div>

      {/* New Project Modal */}
      {groupId && (
        <NewProjectModal
          isOpen={showNewProjectModal}
          onClose={() => setShowNewProjectModal(false)}
          groupId={groupId}
        />
      )}
    </main>
  );
}
