// provider.js - LLM provider factory + interface
// Interface:
//   provider.decomposeTask(description) -> JSON plan
//   provider.planActions(stepTitle, stepDesc, contextText) -> actions array
//   provider.chat(messages) -> assistant reply (optional)

export async function createProvider(config) {
  const [providerName, model] = (config.llmModel || "openai:gpt-4o-mini").split(":");
  if (providerName === "openai") {
    const mod = await import("./deepseekProvider.js");
    return mod.default({ apiKey: config.openaiKey, model });
  }
  // add other providers here...
  throw new Error("Unsupported provider: " + providerName);
}
