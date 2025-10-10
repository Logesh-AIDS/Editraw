import { useEffect, useState } from "react";
import { useParams, useLocation, Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Send, ArrowLeft, Users, Video, Trash2 } from "lucide-react";
import { FirebaseGroup, FirebaseMessage, FirebaseUser } from "@/types/firebase";
import { getGroup } from "@/lib/firebaseGroups";
import { onMessagesChange, sendMessage, deleteMessage } from "@/lib/firebaseMessages";
import { getUser } from "@/lib/firebaseUsers";
import { format } from "date-fns";
import { Timestamp } from "firebase/firestore";
import { getAvatarEmoji } from "@/lib/avatarEmoji";

export default function Groups() {
  const params = useParams<{ groupId: string }>();
  const { user, isAdmin } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [group, setGroup] = useState<FirebaseGroup | null>(null);
  const [messages, setMessages] = useState<FirebaseMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [userCache, setUserCache] = useState<Record<string, FirebaseUser>>({});

  useEffect(() => {
    if (!params.groupId) return;

    const loadGroup = async () => {
      const groupData = await getGroup(params.groupId);
      if (groupData) {
        setGroup(groupData);
      } else {
        toast({
          title: "Error",
          description: "Group not found",
          variant: "destructive",
        });
        setLocation("/");
      }
    };

    loadGroup();

    const unsubscribe = onMessagesChange(params.groupId, (messagesData) => {
      setMessages(messagesData);
      
      messagesData.forEach(async (msg) => {
        if (!userCache[msg.senderId]) {
          const userData = await getUser(msg.senderId);
          if (userData) {
            setUserCache((prev) => ({ ...prev, [msg.senderId]: userData }));
          }
        }
      });
    });

    return () => unsubscribe();
  }, [params.groupId]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !params.groupId) return;

    setSending(true);
    try {
      await sendMessage(params.groupId, user.uid, newMessage.trim());
      setNewMessage("");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (messageId: string) => {
    try {
      await deleteMessage(messageId);
      toast({
        title: "Success",
        description: "Message deleted",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete message",
        variant: "destructive",
      });
    }
  };

  const getSenderName = (senderId: string) => {
    const sender = userCache[senderId];
    if (!sender) return "Loading...";
    
    if (isAdmin) {
      return sender.name;
    }
    
    if (sender.role === "editor") {
      return sender.name;
    }
    
    return "Anonymous Client";
  };

  const formatMessageTimestamp = (timestamp: any): string => {
    try {
      // Handle null or undefined
      if (!timestamp) {
        return "Just now";
      }

      // Convert Firestore Timestamp to JS Date if needed
      let date: Date;
      if (timestamp instanceof Timestamp) {
        date = timestamp.toDate();
      } else if (timestamp instanceof Date) {
        date = timestamp;
      } else {
        return "Just now";
      }

      // Validate the date
      if (isNaN(date.getTime())) {
        return "Just now";
      }

      // Format the date
      return format(date, "MMM d, h:mm a");
    } catch (error) {
      console.error("Error formatting timestamp:", error);
      return "Unknown time";
    }
  };

  // Helper function to determine if timestamp should be shown
  const shouldShowTimestamp = (currentMessage: FirebaseMessage, previousMessage: FirebaseMessage | null): boolean => {
    // Always show for first message
    if (!previousMessage) return true;

    // Show if sender changed
    if (currentMessage.senderId !== previousMessage.senderId) return true;

    // Show if there's a time gap of more than 5 minutes
    try {
      const currentTime = currentMessage.timestamp instanceof Timestamp 
        ? currentMessage.timestamp.toDate() 
        : currentMessage.timestamp instanceof Date 
          ? currentMessage.timestamp 
          : null;
      
      const previousTime = previousMessage.timestamp instanceof Timestamp 
        ? previousMessage.timestamp.toDate() 
        : previousMessage.timestamp instanceof Date 
          ? previousMessage.timestamp 
          : null;

      if (currentTime && previousTime) {
        const timeDiffMinutes = (currentTime.getTime() - previousTime.getTime()) / (1000 * 60);
        if (timeDiffMinutes > 5) return true;

        // Show if it's a different day
        const currentDay = currentTime.toDateString();
        const previousDay = previousTime.toDateString();
        if (currentDay !== previousDay) return true;
      }
    } catch (error) {
      console.error("Error comparing timestamps:", error);
    }

    return false;
  };

  if (!group) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col" data-testid="page-groups">
      {/* Header */}
      <div className="border-b bg-card p-4">
        <div className="container mx-auto max-w-6xl flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold" data-testid="text-group-name">
                {group.name}
              </h1>
              <p className="text-sm text-muted-foreground">{group.members.length} members</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href={`/groups/${params.groupId}/info`}>
              <Button variant="outline" size="sm" data-testid="button-group-info">
                <Users className="w-4 h-4 mr-2" />
                Group Info
              </Button>
            </Link>
            <Link href="/reels">
              <Button variant="outline" size="sm" data-testid="button-reels">
                <Video className="w-4 h-4 mr-2" />
                Reels
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="container mx-auto max-w-4xl space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No messages yet. Start the conversation!</p>
            </div>
          ) : (
            messages.map((message, index) => {
              const isOwnMessage = message.senderId === user?.uid;
              const previousMessage = index > 0 ? messages[index - 1] : null;
              const showTimestamp = shouldShowTimestamp(message, previousMessage);
              const showAvatar = !previousMessage || previousMessage.senderId !== message.senderId;
              
              return (
                <div
                  key={message.id}
                  className={`flex gap-3 ${isOwnMessage ? "flex-row-reverse" : ""} ${!showTimestamp ? "mt-1" : ""}`}
                  data-testid={`message-${message.id}`}
                >
                  {/* Show avatar only when sender changes or first message */}
                  {showAvatar ? (
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="text-lg">
                        {getAvatarEmoji(message.senderId)}
                      </AvatarFallback>
                    </Avatar>
                  ) : (
                    <div className="w-8" /> // Spacer to maintain alignment
                  )}
                  
                  <div className={`flex-1 ${isOwnMessage ? "text-right" : ""}`}>
                    {/* Only show sender name and timestamp when there's a discontinuity */}
                    {showTimestamp && (
                      <div className={`flex items-center gap-2 mb-1 ${isOwnMessage ? "justify-end" : ""}`}>
                        <span className="text-sm font-medium">
                          {getSenderName(message.senderId)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatMessageTimestamp(message.timestamp)}
                        </span>
                      </div>
                    )}
                    
                    <Card className={`inline-block p-3 ${isOwnMessage ? "bg-primary text-primary-foreground" : ""}`}>
                      <p className="text-sm">{message.messageText}</p>
                    </Card>
                    
                    {isAdmin && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-1"
                        onClick={() => handleDeleteMessage(message.id)}
                        data-testid={`button-delete-${message.id}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Message Input */}
      <div className="border-t bg-card p-4">
        <div className="container mx-auto max-w-4xl">
          <form onSubmit={handleSendMessage} className="flex gap-2">
            <Input
              type="text"
              placeholder="Type a message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              disabled={sending}
              data-testid="input-message"
              className="flex-1"
            />
            <Button type="submit" disabled={sending || !newMessage.trim()} data-testid="button-send">
              <Send className="w-4 h-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
