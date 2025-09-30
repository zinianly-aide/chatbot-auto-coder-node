// provider.js - LLM provider factory + interface
// Interface:
//   provider.decomposeTask(description) -> JSON plan
//   provider.planActions(stepTitle, stepDesc, contextText) -> actions array
//   provider.chat(messages) -> assistant reply (optional)

export async function createProvider(config) {
  const [providerName, model] = (config.llmModel || "deepseek:deepseek-chat").split(":");
  if (providerName === "deepseek") {
    const mod = await import("./deepseekProvider.js");
    return mod.default({ apiKey: config.deepseekApiKey, model });
  }
  // add other providers here...
  throw new Error("Unsupported provider: " + providerName);
}
