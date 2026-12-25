// Monetag rewarded ad shown before each game. The SDK script in __root.tsx defines window.show_12567845.
// If the SDK did not load or the ad fails, the game still starts so players are never stuck.
export async function showAd(): Promise<void> {
  const show = (window as unknown as Record<string, unknown>)["show_12567845"];
  if (typeof show !== "function") return;
  try {
    await (show as () => Promise<unknown>)();
  } catch {
    // ad unavailable
  }
}
