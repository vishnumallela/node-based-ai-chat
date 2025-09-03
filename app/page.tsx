"use client";
import { useCallback, useMemo } from "react";
import {
  ReactFlow,
  Background,
  Controls,
  addEdge,
  useEdgesState,
  useNodesState,
  Connection,
  Node,
  Edge,
  NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import ChatNode, { ChatNodeData } from "./components/chat-node";
import { Plus } from "lucide-react";

export default function Home() {
  const nodeTypes = useMemo<NodeTypes>(() => ({ chat: ChatNode }), []);

  const [nodes, setNodes, onNodesChange] = useNodesState<Node<ChatNodeData>>(
    []
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const defaultChatData = useCallback(
    (): ChatNodeData => ({
      model: "gpt-4o-mini",
      provider: "openai",
      input: "",
      output: "",
      isLoading: false,
      error: "",
      updateNode: () => {},
      onInfer: () => {},
      onDelete: () => {},
    }),
    []
  );

  const updateNode = useCallback(
    (id: string, partial: Partial<ChatNodeData>) => {
      setNodes((nds) =>
        nds.map((n) =>
          n.id === id ? { ...n, data: { ...n.data, ...partial } } : n
        )
      );
    },
    [setNodes]
  );

  const getConversationHistory = useCallback(
    (targetId: string): string[] => {
      const collected: string[] = [];
      const visited = new Set<string>();
      function dfs(nodeId: string) {
        if (visited.has(nodeId)) return;
        visited.add(nodeId);
        const incoming = edges.filter((e) => e.target === nodeId);

        for (const e of incoming) {
          const sourceNode = nodes.find((n) => n.id === e.source);

          if (sourceNode) {
            // First collect from ancestors
            dfs(sourceNode.id);
            // Then add this node's conversation
            const input = sourceNode.data.input?.trim();
            const output = sourceNode.data.output?.trim();
            if (input) {
              collected.push(`User: ${input}`);
            }
            if (output) {
              collected.push(`Assistant: ${output}`);
            }
          }
        }
      }
      dfs(targetId);
      return collected;
    },
    [edges, nodes]
  );

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => addEdge(connection, eds));
    },
    [setEdges]
  );

  const onAddNode = useCallback(() => {
    const id = `n${Math.floor(Math.random() * 1_000_000)}`;
    setNodes((nds) =>
      nds.concat({
        id,
        type: "chat",
        position: {
          x: 200 + Math.random() * 200,
          y: 100 + Math.random() * 200,
        },
        data: defaultChatData(),
      })
    );
  }, [setNodes, defaultChatData]);

  const onDeleteNode = useCallback((id: string) => {
    setNodes((nds) => nds.filter((n) => n.id !== id));
    setEdges((eds) => eds.filter((e) => e.source !== id && e.target !== id));
  }, [setNodes, setEdges]);

  const onInfer = useCallback(
    async (id: string) => {
      const node = nodes.find((n) => n.id === id);
      if (!node) return;

      const history = getConversationHistory(id);

      // Build proper message structure
      const systemPrompt =
        history.length > 0
          ? `You are a helpful AI assistant. The conversation history below contains previous messages from connected chat nodes. Treat this as one continuous conversation and reference the previous context naturally when relevant.`
          : "You are a helpful AI assistant.";

      const messages = [{ role: "system", content: systemPrompt }];

      // Add conversation history as alternating user/assistant messages
      for (let i = 0; i < history.length; i++) {
        const line = history[i];
        if (line.startsWith("User: ")) {
          messages.push({ role: "user", content: line.substring(6) });
        } else if (line.startsWith("Assistant: ")) {
          messages.push({ role: "assistant", content: line.substring(11) });
        }
      }

      // Add current user input
      messages.push({ role: "user", content: node.data.input });

      updateNode(id, { isLoading: true, error: "", output: "" });
      try {
        const res = await fetch("/api/infer", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ 
            model: node.data.model, 
            provider: node.data.provider,
            messages 
          }),
        });
        
        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData?.error || "Request failed");
        }

        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        let output = "";

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value);
            output += chunk;
            updateNode(id, { output });
          }
        }
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : String(e);
        updateNode(id, { error: message });
      } finally {
        updateNode(id, { isLoading: false });
      }
    },
    [nodes, getConversationHistory, updateNode]
  );

  const nodesWithHandlers: Node<ChatNodeData>[] = nodes.map((n) => ({
    ...n,
    data: { ...n.data, updateNode, onInfer, onDelete: onDeleteNode },
  }));

  return (
    <div className="h-screen w-screen">
      <div className="absolute z-10 m-3">
        <button
          onClick={onAddNode}
          className="w-8 h-8 rounded-full bg-white border border-gray-200 shadow-sm hover:shadow-md hover:bg-gray-50 flex items-center justify-center transition-all"
          title="Add Chat Node"
        >
          <Plus className="h-4 w-4 text-gray-600" />
        </button>
      </div>
      <ReactFlow
        nodes={nodesWithHandlers}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
      >
        <Background />
        <Controls />
      </ReactFlow>
    </div>
  );
}
