/**
 * Extracts and parses a JSON payload returned by a model, stripping optional markdown fences.
 */
export function extractJsonPayload(rawText: string): unknown {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) {
      throw new Error("AI response did not contain valid JSON.");
    }
    return JSON.parse(match[0]);
  }
}
