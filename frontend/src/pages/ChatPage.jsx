// frontend/src/pages/ChatPage.jsx
import { useEffect, useState, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Send, Bot, User, Sparkles, Database } from 'lucide-react';
import { getDatasets, sendChatMessage } from '../services/api';

const QUICK_PROMPTS = [
  'Compare active session duration vs. dormant session duration',
  'Which forward-chaining risk rules fired on this dataset?',
  'What are the top backward-chaining bottlenecks to reach a score of 75?',
  'Summarize the data cleaning report and key engagement trends',
];

export default function ChatPage() {
  const [searchParams] = useSearchParams();
  const initialDatasetId = searchParams.get('dataset') || '';

  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(initialDatasetId);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        "Hi! I'm PulseIQ Assistant powered by Gemini. Select a dataset and ask me anything about your event data — trends, active vs. dormant session durations, rule-based AI insights, or cleaning reports.",
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    getDatasets()
      .then((res) => {
        const list = res.data?.datasets || res.data?.data || res.data || [];
        const arr = Array.isArray(list) ? list : [];
        setDatasets(arr);
        if (!selectedDatasetId && arr.length > 0) {
          setSelectedDatasetId(arr[0]._id);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (overrideText) => {
    const textToSend = String(overrideText ?? input).trim();
    if (!textToSend || loading) return;

    const userMsg = { role: 'user', content: textToSend };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    if (!overrideText) setInput('');
    setLoading(true);

    try {
      const res = await sendChatMessage({
        datasetId: selectedDatasetId || undefined,
        message: textToSend,
        history: nextHistory.slice(-8),
      });

      const reply =
        res.data?.reply ||
        res.data?.response ||
        res.data?.message ||
        'No response returned.';
      const source = res.data?.source;

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: reply,
          source,
        },
      ]);
    } catch (err) {
      const errMsg =
        err.response?.data?.message ||
        err.message ||
        'Failed to reach PulseIQ backend.';
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠️ Error: ${errMsg}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="border-b border-slate-800 bg-slate-900/80 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">PulseIQ Gemini Assistant</h2>
            <p className="text-xs text-slate-400">
              Dataset-grounded behavioral analytics &amp; inference copilot
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-slate-400" />
          <select
            value={selectedDatasetId}
            onChange={(e) => setSelectedDatasetId(e.target.value)}
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            {datasets.length === 0 && <option value="">No datasets uploaded</option>}
            {datasets.map((ds) => (
              <option key={ds._id} value={ds._id}>
                {ds.name} ({(ds.rowCount ?? 0).toLocaleString()} rows)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map((msg, i) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={i}
              className={`flex items-start gap-3 max-w-3xl ${
                isUser ? 'ml-auto flex-row-reverse' : ''
              }`}
            >
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  isUser
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-800 border border-slate-700 text-indigo-400'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div
                className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  isUser
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-900 border border-slate-800 text-slate-200'
                }`}
              >
                {msg.content}
                {msg.source && (
                  <div className="mt-2 pt-1.5 border-t border-slate-800 text-[11px] text-slate-400">
                    Model: {msg.source}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-center gap-3 max-w-3xl text-xs text-slate-400">
            <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-400">
              <Bot className="w-4 h-4 animate-pulse" />
            </div>
            <span>Analyzing dataset metrics with Gemini...</span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Quick Prompts */}
      <div className="px-6 pb-2 flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={loading}
            onClick={() => handleSend(prompt)}
            className="text-xs px-3 py-1.5 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 transition-colors disabled:opacity-50"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-4 border-t border-slate-800 bg-slate-900/60"
      >
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Gemini about session duration, dormant gaps, rules, or retention..."
            className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-sm font-medium flex items-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </div>
      </form>
    </div>
  );
}