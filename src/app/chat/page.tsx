"use client";

import AskVayu from "@/components/AskVayu";

export default function ChatPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4">
        <h1 className="text-xl font-bold text-slate-900 dark:text-white">Ask Vayu</h1>
        <p className="text-sm text-slate-500">AI-powered air quality assistant with tool-calling</p>
      </div>
      <AskVayu />
    </div>
  );
}
