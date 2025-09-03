import { NextRequest } from "next/server";
import { streamText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const modelId = String(body?.model || "gpt-4o-mini");
    const provider = String(body?.provider || "openai");
    const messages = body?.messages || [];
    const prompt = String(body?.prompt || "");

    // Support both new messages format and legacy prompt format
    if (!messages.length && !prompt) {
      return new Response(
        JSON.stringify({ error: "Messages or prompt is required" }),
        { status: 400, headers: { "content-type": "application/json" } }
      );
    }

    let result;

    if (provider === "anthropic") {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) {
        return new Response(
          JSON.stringify({ error: "Missing ANTHROPIC_API_KEY" }),
          { status: 500, headers: { "content-type": "application/json" } }
        );
      }
      const anthropic = createAnthropic({ apiKey });
      
      result = await streamText({
        model: anthropic(modelId),
        ...(messages.length > 0 ? { messages } : { prompt }),
      });
    } else {
      const apiKey = process.env.OPENAI_API_KEY;
      if (!apiKey) {
        return new Response(
          JSON.stringify({ error: "Missing OPENAI_API_KEY" }),
          { status: 500, headers: { "content-type": "application/json" } }
        );
      }
      const openai = createOpenAI({ apiKey });
      
      result = await streamText({
        model: openai(modelId),
        ...(messages.length > 0 ? { messages } : { prompt }),
      });
    }

    return result.toTextStreamResponse();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { "content-type": "application/json" } }
    );
  }
}


