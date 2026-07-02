const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY || "";

const tools = [
  {
    functionDeclarations: [
      {
        name: "navigateToDestination",
        description:
          "Set the route destination to a specific location (e.g. city, place, store)",
        parameters: {
          type: "OBJECT",
          properties: {
            destination: {
              type: "STRING",
              description:
                "The name of the destination (e.g. Cafe Mocha, Las Vegas, Home)",
            },
          },
          required: ["destination"],
        },
      },
      {
        name: "openDashboard",
        description: "Open the Fuel, Fatigue, or Group Ride AI dashboard",
        parameters: {
          type: "OBJECT",
          properties: {
            dashboardType: {
              type: "STRING",
              description:
                "The type of dashboard to open: 'fuel', 'fatigue', or 'group'",
            },
          },
          required: ["dashboardType"],
        },
      },
      {
        name: "callContact",
        description: "Call a person in the user's contacts list",
        parameters: {
          type: "OBJECT",
          properties: {
            contactName: {
              type: "STRING",
              description: "The name of the person to call",
            },
          },
          required: ["contactName"],
        },
      },
      {
        name: "sendMessage",
        description: "Draft and send a text message to a contact",
        parameters: {
          type: "OBJECT",
          properties: {
            contactName: {
              type: "STRING",
              description: "The name of the person to message",
            },
            message: {
              type: "STRING",
              description:
                "The text message content. If not provided, it will just open the drafting screen.",
            },
          },
          required: ["contactName"],
        },
      },
      {
        name: "playMusic",
        description: "Open the music player or start playing a playlist",
        parameters: {
          type: "OBJECT",
          properties: {},
        },
      },
      {
        name: "pauseMusic",
        description: "Pause the currently playing music",
        parameters: {
          type: "OBJECT",
          properties: {},
        },
      },
      {
        name: "getRideScore",
        description: "Get the user's safety score from their last ride",
        parameters: {
          type: "OBJECT",
          properties: {},
        },
      },
    ],
  },
];

export type VoiceAction =
  | { type: "navigate"; destination: string }
  | { type: "dashboard"; dashboardType: string }
  | { type: "call"; contactName: string }
  | { type: "message"; contactName: string; message?: string }
  | { type: "music_play" }
  | { type: "music_pause" }
  | { type: "score" }
  | { type: "speak"; text: string };

export async function processVoiceCommand(
  userInput: string,
): Promise<VoiceAction> {
  if (!apiKey) {
    console.error("Gemini API Key is missing!");
    return { type: "speak", text: "API key is missing." };
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: "You are RiderMate, an intelligent AI voice assistant for motorcycle riders. Your job is to assist the rider by mapping their request to the appropriate function. If the user asks a general question, do not call a function; simply answer in a short, conversational, and helpful manner (under 2 sentences) so it can be spoken out loud. Keep answers extremely brief.",
            },
          ],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userInput }],
          },
        ],
        tools: tools,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API Error:", data);
      throw new Error(data.error?.message || "Gemini API failed");
    }

    const firstCandidate = data.candidates?.[0];
    const parts = firstCandidate?.content?.parts || [];

    // Check if the model decided to call a function
    const functionCallPart = parts.find((p: any) => p.functionCall);

    if (functionCallPart) {
      const call = functionCallPart.functionCall;

      switch (call.name) {
        case "navigateToDestination":
          return {
            type: "navigate",
            destination: call.args.destination as string,
          };
        case "openDashboard":
          return {
            type: "dashboard",
            dashboardType: call.args.dashboardType as string,
          };
        case "callContact":
          return { type: "call", contactName: call.args.contactName as string };
        case "sendMessage":
          return {
            type: "message",
            contactName: call.args.contactName as string,
            message: call.args.message as string,
          };
        case "playMusic":
          return { type: "music_play" };
        case "pauseMusic":
          return { type: "music_pause" };
        case "getRideScore":
          return { type: "score" };
      }
    }

    // If no function was called, return the text response
    const textPart = parts.find((p: any) => p.text);
    return {
      type: "speak",
      text: textPart?.text || "I didn't understand that.",
    };
  } catch (error: any) {
    console.error("Gemini Error:", error.message);
    return { type: "speak", text: "Sorry, my AI engine encountered an error." };
  }
}
