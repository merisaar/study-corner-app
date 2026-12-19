// Jest stand-in for expo-crypto: Node provides randomUUID on the global crypto object.
export function randomUUID(): string {
  return globalThis.crypto.randomUUID();
}
