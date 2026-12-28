import { redirect } from "next/navigation";

/** Ancienne adresse : tout est réuni dans Notifications. */
export default function PrayerSettingsPage() {
  redirect("/settings/notifications");
}
