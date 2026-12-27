import { env } from "cloudflare:workers";

const DIMENSIONS = 512;

/** Texts that share words get similar vectors. Vectors from two models have nothing in common, as with real ones. */
function embedding(model: string, text: string): number[] {
  const vector = new Array<number>(DIMENSIONS).fill(0);
  for (const word of text.toLowerCase().match(/\p{L}+/gu) ?? []) {
    let hash = 0;
    for (const character of model + word) hash = (hash * 31 + character.codePointAt(0)!) % DIMENSIONS;
    vector[hash]! += 1;
  }
  return vector;
}

function similarity(a: readonly number[], b: readonly number[]): number {
  const dot = (x: readonly number[], y: readonly number[]) => x.reduce((sum, value, i) => sum + value * y[i]!, 0);
  return dot(a, b) / (Math.sqrt(dot(a, a) * dot(b, b)) || 1);
}

/** Workers AI and Vectorize have no local version, so tests replace them with working in-memory ones. */
export function fakeCloudflare() {
  const stored = new Map<string, VectorizeVector>();
  const AI = {
    run: async (model: string, { text }: { text: string[] }) => ({ data: text.map((one) => embedding(model, one)) }),
  };
  const RULES = {
    upsert: async (vectors: VectorizeVector[]) => {
      for (const vector of vectors) stored.set(vector.id, vector);
    },
    query: async (vector: number[], { namespace, topK }: { namespace: string; topK: number }) => {
      const matches = [...stored.values()]
        .filter((one) => one.namespace === namespace)
        .map(({ id, values, metadata }) => ({ id, metadata, score: similarity(vector, values as number[]) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, topK);
      return { count: matches.length, matches };
    },
  };
  return Object.assign(env, { AI: AI as unknown as Ai, RULES: RULES as unknown as VectorizeIndex });
}
