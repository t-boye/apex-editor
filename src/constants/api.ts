export const API_ENDPOINTS = {
  CHAT: "/api/chat",
  GENERATE_IMAGE: "/api/generate-image",
  GENERATE_AUDIO: "/api/generate-audio",
  SCHEMA: "/api/schema",
  SCHEME: {
    BASE: "/api/scheme",
    CREATE: "/api/scheme/create",
    RUN: (id: string) => `/api/scheme/run/${id}`
  }
} as const;
