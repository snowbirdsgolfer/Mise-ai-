
import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Sparkles, Loader2, Info, ChevronDown, User, Bot } from 'lucide-react';
import { chatWithMiseAI } from '../services/geminiService';

interface Message {
    role: 'user' | 'model';
    text: string;
}

interface ChatBotProps {
    externalTrigger?: string; // Message to auto-send when a help icon is clicked
}

export const ChatBot: React.FC<ChatBotProps> = ({ externalTrigger }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState<Message[]>([
        { role: 'model', text: "Hello! I am your MISE AI Guide. How can I help you manage your restaurant today?" }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    // Handle external triggers from Help Icons
    useEffect(() => {
        if (externalTrigger) {
            setIsOpen(true);
            handleSend(externalTrigger);
        }
    }, [externalTrigger]);

    const handleSend = async (textToSend?: string) => {
        const messageText = textToSend || input;
        if (!messageText.trim() || isLoading) return;

        const newMessages = [...messages, { role: 'user', text: messageText } as Message];
        setMessages(newMessages);
        setInput('');
        setIsLoading(true);

        try {
            // Prepare history for API (mapping roles)
            const history = messages.map(m => ({
                role: m.role,
                parts: [{ text: m.text }]
            }));

            const response = await chatWithMiseAI(messageText, history);
            setMessages([...newMessages, { role: 'model', text: response }]);
        } catch (e) {
            setMessages([...newMessages, { role: 'model', text: "Sorry, I'm having trouble connecting right now." }]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-[100] flex flex-col items-end">
            {/* Chat Window */}
            {isOpen && (
                <div className="mb-4 w-80 md:w-96 h-[500px] bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 zoom-in-95">
                    {/* Header */}
                    <div className="p-4 bg-stone-900 text-white flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-blue-600 rounded-lg">
                                <Sparkles className="w-4 h-4" />
                            </div>
                            <div>
                                <h3 className="font-bold text-sm">MISE AI Guide</h3>
                                <div className="flex items-center gap-1">
                                    <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                                    <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Online</span>
                                </div>
                            </div>
                        </div>
                        <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-white transition-colors">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Messages Area */}
                    <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50/50">
                        {messages.map((m, idx) => (
                            <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                                    m.role === 'user' 
                                    ? 'bg-blue-600 text-white rounded-br-none shadow-md' 
                                    : 'bg-white text-gray-700 rounded-bl-none border border-gray-100 shadow-sm'
                                }`}>
                                    <div className="flex items-center gap-1.5 mb-1 opacity-60 text-[10px] uppercase font-bold">
                                        {m.role === 'user' ? <><User className="w-2.5 h-2.5" /> You</> : <><Bot className="w-2.5 h-2.5" /> Guide</>}
                                    </div>
                                    <div className="whitespace-pre-wrap leading-relaxed">{m.text}</div>
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="bg-white p-3 rounded-2xl rounded-bl-none border border-gray-100 shadow-sm">
                                    <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Input Area */}
                    <div className="p-4 bg-white border-t border-gray-100">
                        <div className="relative flex items-center">
                            <input 
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="Ask me how to use this field..."
                                className="w-full pl-4 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
                            />
                            <button 
                                onClick={() => handleSend()}
                                disabled={!input.trim() || isLoading}
                                className="absolute right-2 p-2 text-blue-600 hover:bg-blue-50 rounded-lg disabled:opacity-30 transition-all"
                            >
                                <Send className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toggle Button */}
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={`p-4 rounded-full shadow-2xl transition-all active:scale-90 group ${
                    isOpen ? 'bg-white text-stone-900 border border-gray-200' : 'bg-stone-900 text-white hover:bg-stone-800'
                }`}
            >
                {isOpen ? <ChevronDown className="w-7 h-7" /> : (
                    <div className="relative">
                        <MessageSquare className="w-7 h-7" />
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-white"></div>
                    </div>
                )}
            </button>
        </div>
    );
};
