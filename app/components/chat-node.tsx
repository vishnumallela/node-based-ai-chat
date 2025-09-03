"use client";
import { useCallback } from "react";
import { Handle, Position, NodeProps } from "@xyflow/react";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Trash2 } from "lucide-react";



const MODELS = [
  { id: "gpt-4o-mini", label: "OpenAI: gpt-4o-mini", provider: "openai" },
  { id: "gpt-4o", label: "OpenAI: gpt-4o", provider: "openai" },
  { id: "o4-mini", label: "OpenAI: o4-mini", provider: "openai" },
  { id: "claude-3-5-sonnet-latest", label: "Anthropic: Claude 3.5 Sonnet", provider: "anthropic" },
  { id: "claude-3-5-haiku-latest", label: "Anthropic: Claude 3.5 Haiku", provider: "anthropic" },
  { id: "claude-3-opus-latest", label: "Anthropic: Claude 3 Opus", provider: "anthropic" },
];

export type ChatNodeData = {
  model: string;
  provider: string;
  input: string;
  output?: string;
  isLoading?: boolean;
  error?: string;
  updateNode: (id: string, partial: Partial<ChatNodeData>) => void;
  onInfer: (id: string) => Promise<void> | void;
  onDelete: (id: string) => void;
};

export default function ChatNode(props: NodeProps) {
  const id = props.id;
  const data = props.data as ChatNodeData;

  const setModel = useCallback((m: string) => {
    const selectedModel = MODELS.find(model => model.id === m);
    data.updateNode(id, { 
      model: m, 
      provider: selectedModel?.provider || "openai" 
    });
  }, [data, id]);

  const setInput = useCallback((value: string) => {
    data.updateNode(id, { input: value });
  }, [data, id]);

  return (
    <div className="relative w-[360px] rounded-2xl bg-white border border-gray-200 shadow-sm">
      <Handle type="target" position={Position.Left} className="!w-3 !h-3 !bg-gray-300 !border-2 !border-white" />

      <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
        <Select value={data.model} onValueChange={setModel}>
          <SelectTrigger className="h-auto w-auto p-0 bg-transparent border-0 shadow-none focus:ring-0 focus:ring-offset-0 [&>svg]:hidden">
            <Badge className="rounded-full px-1 py-0 text-[6px] bg-gray-100 hover:bg-gray-200 text-gray-700 border-0 font-medium cursor-pointer transition-colors">
              {data.model}
            </Badge>
          </SelectTrigger>
          <SelectContent className="min-w-[200px]">
            {MODELS.map((m) => (
              <SelectItem key={m.id} value={m.id} className="text-xs">{m.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        
        <button
          onClick={() => data.onDelete(id)}
          className="w-5 h-5 rounded-full bg-gray-100 hover:bg-red-100 hover:text-red-600 flex items-center justify-center transition-all opacity-60 hover:opacity-100"
          title="Delete node"
        >
          <Trash2 className="h-2.5 w-2.5" />
        </button>
      </div>

      <div className="pt-12 px-4 pb-4 space-y-3">
        <textarea
          placeholder="Type your message..."
          value={data.input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              if (!data.isLoading && data.input) {
                data.onInfer(id);
              }
            }
          }}
          className="min-h-8 w-full border-0 bg-transparent p-0 focus:outline-none resize-none text-xs placeholder:text-gray-400 leading-relaxed"
        />

        {data.error && (
          <div className="text-xs text-red-500 px-1">
            {data.error}
          </div>
        )}

        {data.output && (
          <div className="text-xs text-black">
            {data.output}
          </div>
        )}
      </div>

      <Handle type="source" position={Position.Right} className="!w-3 !h-3 !bg-gray-300 !border-2 !border-white" />
    </div>
  );
}


