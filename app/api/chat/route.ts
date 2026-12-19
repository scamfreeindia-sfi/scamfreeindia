type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatRequestBody = {
  source_page: string;
  session_id?: string;
  messages: ChatMessage[];
};

function isChatRequestBody(value: unknown): value is ChatRequestBody {
  if (
    typeof value !== "object" ||
    value === null ||
    !("source_page" in value) ||
    !("messages" in value)
  ) {
    return false;
  }

  const sessionId =
    "session_id" in value ? value.session_id : undefined;

  return (
    typeof value.source_page === "string" &&
    (sessionId === undefined || typeof sessionId === "string") &&
    Array.isArray(value.messages) &&
    value.messages.length > 0 &&
    value.messages.every(
      (message: unknown) =>
        typeof message === "object" &&
        message !== null &&
        "role" in message &&
        (message.role === "user" || message.role === "assistant") &&
        "content" in message &&
        typeof message.content === "string",
    )
  );
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  if (!isChatRequestBody(body)) {
    return Response.json({ error: "Invalid chat request." }, { status: 400 });
  }

  const chatApiUrl =
    process.env.CHAT_API_URL ??
    (process.env.API_URL
      ? `${process.env.API_URL}/api/chat`
      : "https://scamfreeind.in/api/chat");

  try {
    const upstreamResponse = await fetch(chatApiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const responseBody = await upstreamResponse.text();
    return new Response(responseBody, {
      status: upstreamResponse.status,
      headers: {
        "Content-Type":
          upstreamResponse.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Chat API request failed:", error);
    return Response.json(
      {
        reply:
          "Sorry, we couldn't connect to our chat service right now. Please try again shortly.",
        lead_saved: false,
      },
      { status: 502 },
    );
  }
}
