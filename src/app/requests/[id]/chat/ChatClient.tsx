"use client";

import { useEffect, useState, useRef } from "react";
import { Send } from "lucide-react";
import { sendMessage } from "@/app/actions/messages";
import { createClient } from "@/utils/supabase/client";

type Message = {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  created_at: string;
};

interface ChatClientProps {
  initialMessages: Message[];
  requestId: string;
  receiverId: string;
  currentUserId: string;
}

export default function ChatClient({ initialMessages, requestId, receiverId, currentUserId }: ChatClientProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [content, setContent] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const supabase = createClient();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    // Supabase Realtime Subscription
    const channel = supabase
      .channel(`chat_${requestId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `request_id=eq.${requestId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          // Sadece bu iki kişi arasındaki mesajları ekle
          if (
            (newMsg.sender_id === currentUserId && newMsg.receiver_id === receiverId) ||
            (newMsg.sender_id === receiverId && newMsg.receiver_id === currentUserId)
          ) {
            setMessages((prev) => {
              // Aynı mesaj zaten eklendiyse (optimistic update vs) tekrar ekleme
              if (prev.some((m) => m.id === newMsg.id)) return prev;
              return [...prev, newMsg];
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [requestId, receiverId, currentUserId, supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || isSending) return;

    setIsSending(true);
    const formData = new FormData();
    formData.append("request_id", requestId);
    formData.append("receiver_id", receiverId);
    formData.append("content", content);

    const tempContent = content;
    setContent("");

    try {
      await sendMessage(formData);
    } catch (err) {
      console.error("Mesaj gönderilemedi:", err);
      setContent(tempContent); // Hata olursa mesajı geri yükle
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <div className="flex-1 overflow-y-auto p-6 space-y-4 flex flex-col scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-10">İlk mesajı siz gönderin...</div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_id === currentUserId;
            return (
              <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[75%] px-5 py-3 rounded-2xl ${isMe ? 'bg-primary text-black rounded-br-sm' : 'bg-white/10 text-white rounded-bl-sm'}`}>
                  <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                  <span className={`text-[10px] opacity-60 block mt-1 ${isMe ? 'text-right text-black' : 'text-right text-gray-300'}`}>
                    {new Date(msg.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>
      
      <div className="p-4 bg-black/40 border-t border-border/50 mt-auto">
        <form onSubmit={handleSubmit} className="flex gap-2 relative">
          <input 
            type="text" 
            value={content}
            onChange={(e) => setContent(e.target.value)}
            disabled={isSending}
            autoComplete="off"
            placeholder="Mesajınızı yazın..." 
            className="flex-1 bg-white/5 border border-border rounded-full py-3 pl-5 pr-12 text-white focus:outline-none focus:border-primary/50 disabled:opacity-50"
          />
          <button 
            type="submit" 
            disabled={isSending || !content.trim()}
            className="absolute right-2 top-2 w-10 h-10 bg-primary text-black rounded-full flex items-center justify-center hover:brightness-110 transition-all disabled:opacity-50"
          >
            <Send className="w-4 h-4 ml-[-2px]" />
          </button>
        </form>
      </div>
    </>
  );
}
