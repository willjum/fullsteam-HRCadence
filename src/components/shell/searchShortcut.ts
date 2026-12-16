// Both combinations are supported. Only the desktop hint is platform-specific.
export function searchShortcut(device: Pick<Navigator, "platform" | "maxTouchPoints"> & {
  userAgentData?: { platform?: string; mobile?: boolean };
}) {
  const platform = device.userAgentData?.platform || device.platform;
  const mac = /^Mac/i.test(platform);
  if (device.userAgentData?.mobile || /^(iPhone|iPad|iPod|iOS|Android)/i.test(platform) ||
    (mac && device.maxTouchPoints > 1)) return "";
  return mac ? "⌘ K" : "Ctrl K";
}
