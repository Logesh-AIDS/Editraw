import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { ArrowLeft, Info, Send, Users, Edit } from "lucide-react";
import { queryClient, apiRequest } from "@/lib/queryClient";
import type { PriceGroup, Message, User, GroupMembership } from "@shared/schema";
import { isAdmin } from "@/lib/adminUtils";
import { EditGroupModal } from "@/components/edit-group-modal";

export default function Groups() {
  const params = useParams();
  const { user } = useAuth();
  const groupId = params.groupId;
  const [messageText, setMessageText] = useState("");
  const [editGroupModalOpen, setEditGroupModalOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: group } = useQuery<PriceGroup>({
    queryKey: ["/api/groups", groupId],
    enabled: !!groupId,
    retry: false,
  });

  const { data: memberships = [] } = useQuery<GroupMembership[]>({
    queryKey: ["/api/user/memberships"],
    enabled: !!user,
    retry: false,
  });

  const { data: messages = [] } = useQuery<Message[]>({
    queryKey: ["/api/groups", groupId, "messages"],
    enabled: !!groupId,
    retry: false,
  });

  const isMember = memberships.some(m => m.groupId === groupId);

  const joinGroupMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/groups/${groupId}/join`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/memberships"] });
    },
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      await apiRequest("POST", `/api/groups/${groupId}/messages`, {
        content,
        messageType: "text",
        isAnonymous: false,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "messages"] });
      setMessageText("");
    },
  });

  useEffect(() => {
    const handleWebSocketMessage = (event: CustomEvent) => {
      const message = event.detail;
      if (message.groupId === groupId) {
        if (message.type === "member_joined" || message.type === "member_left" || message.type === "member_removed") {
          queryClient.invalidateQueries({ queryKey: ["/api/user/memberships"] });
          queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "members"] });
        } else if (message.type === "group_updated") {
          queryClient.invalidateQueries({ queryKey: ["/api/groups"] });
          queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId] });
        } else {
          queryClient.invalidateQueries({ queryKey: ["/api/groups", groupId, "messages"] });
        }
      }
    };

    window.addEventListener("websocket-message", handleWebSocketMessage as EventListener);
    return () => {
      window.removeEventListener("websocket-message", handleWebSocketMessage as EventListener);
    };
  }, [groupId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = () => {
    if (messageText.trim()) {
      sendMessageMutation.mutate(messageText);
    }
  };

  if (!user || !group) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isMember) {
    return (
      <div className="flex flex-col h-screen" data-testid="page-group-join">
        <header className="bg-card border-b border-border px-4 py-3" data-testid="header-group">
          <div className="flex items-center gap-3">
            <Link href="/" data-testid="link-back-home">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <Avatar className="w-10 h-10">
              {group.logoUrl ? (
                <AvatarImage src={group.logoUrl} alt={group.name} />
              ) : (
                <AvatarFallback>
                  <Users className="w-5 h-5" />
                </AvatarFallback>
              )}
            </Avatar>
            <div>
              <h2 className="font-semibold" data-testid="text-group-name">
                {group.name}
              </h2>
              <p className="text-xs text-muted-foreground" data-testid="text-group-budget">
                ${group.minBudget}{group.maxBudget ? ` - $${group.maxBudget}` : "+"}
              </p>
            </div>
          </div>
        </header>
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <Users className="w-20 h-20 text-muted-foreground mb-4" />
          <h2 className="text-2xl font-bold mb-2" data-testid="text-join-title">Join {group.name}</h2>
          <p className="text-muted-foreground text-center mb-6 max-w-md" data-testid="text-join-description">
            {group.description || "Join this group to access the feed, discussions, and connect with other members."}
          </p>
          <Button 
            onClick={() => joinGroupMutation.mutate()}
            disabled={joinGroupMutation.isPending}
            size="lg"
            data-testid="button-join-group"
          >
            {joinGroupMutation.isPending ? "Joining..." : "Join Group"}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen" data-testid="page-group-chat">
      {/* Header */}
      <header className="bg-card border-b border-border px-4 py-3" data-testid="header-group">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" data-testid="link-back-home">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            
            <Link href={`/groups/${groupId}/info`} data-testid="link-group-info">
              <div className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity" data-testid="button-group-info">
                <Avatar className="w-10 h-10">
                  {group.logoUrl ? (
                    <AvatarImage src={group.logoUrl} alt={group.name} />
                  ) : (
                    <AvatarFallback>
                      <Users className="w-5 h-5" />
                    </AvatarFallback>
                  )}
                </Avatar>
                <div>
                  <h2 className="font-semibold" data-testid="text-group-name">
                    {group.name}
                  </h2>
                  <p className="text-xs text-muted-foreground" data-testid="text-group-budget">
                    ${group.minBudget}{group.maxBudget ? ` - $${group.maxBudget}` : "+"}
                  </p>
                </div>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin(user) && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setEditGroupModalOpen(true)}
                data-testid="button-edit-group"
              >
                <Edit className="w-5 h-5" />
              </Button>
            )}
            <Link href={`/groups/${groupId}/info`} data-testid="link-info-icon">
              <Button variant="ghost" size="icon" data-testid="button-info-icon">
                <Info className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Messages Area */}
      <ScrollArea className="flex-1 px-4">
        <div className="py-4 space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground" data-testid="text-no-messages">
                No messages yet. Start the conversation!
              </p>
            </div>
          ) : (
            messages.map((message) => {
              const isOwnMessage = message.senderId === (user as User).id;
              return (
                <div
                  key={message.id}
                  className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                  data-testid={`message-${message.id}`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg px-4 py-2 ${
                      isOwnMessage
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    {!isOwnMessage && (
                      <p className="text-xs font-medium mb-1" data-testid={`message-sender-${message.id}`}>
                        User {message.senderId.slice(0, 8)}
                      </p>
                    )}
                    <p className="text-sm" data-testid={`message-content-${message.id}`}>
                      {message.content}
                    </p>
                    <p className="text-xs opacity-70 mt-1" data-testid={`message-time-${message.id}`}>
                      {new Date(message.createdAt!).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Message Input */}
      <div className="border-t border-border p-4 bg-card" data-testid="footer-message-input">
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="Type a message..."
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
            className="flex-1"
            data-testid="input-message"
          />
          <Button
            onClick={handleSendMessage}
            disabled={!messageText.trim() || sendMessageMutation.isPending}
            data-testid="button-send"
          >
            <Send className="w-5 h-5" />
          </Button>
        </div>
      </div>

      {/* Edit Group Modal */}
      <EditGroupModal
        isOpen={editGroupModalOpen}
        onClose={() => setEditGroupModalOpen(false)}
        group={group || null}
      />
    </div>
  );
}
