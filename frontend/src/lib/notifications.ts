export const NOTIFY_KEY = "notify";
export const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";

export const notificationsSupported = () => "Notification" in window;

export async function requestNotifications(): Promise<boolean> {
  if (!notificationsSupported()) return false;
  return (await Notification.requestPermission()) === "granted";
}

/** Some mobile browsers only allow notifications from a service worker and throw here. */
export function notify(id: string, title: string, body: string): void {
  if (!notificationsSupported() || Notification.permission !== "granted") return;
  try {
    new Notification(title, { body, icon: "/icon.svg", tag: id });
  } catch {
    // The alert is still visible in the app itself.
  }
}
