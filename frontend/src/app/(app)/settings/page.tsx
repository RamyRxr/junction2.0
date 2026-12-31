"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Confirm } from "@/components/common/confirm";
import { PageHeader, Panel } from "@/components/common/page";
import { Segmented } from "@/components/common/segmented";
import { ThresholdForm } from "@/components/settings/threshold-form";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { canEditThresholds, canManageCentres } from "@/domain/monitoring";
import { NOTIFY_KEY, isBoolean, requestNotifications } from "@/lib/notifications";
import { usePersistentState } from "@/lib/use-persistent-state";
import { useAuth, useCurrentUser } from "@/providers/auth";
import { useFarmData } from "@/providers/farm-data";
import { usePreferences } from "@/providers/preferences";

export default function SettingsPage() {
  const { t, language, setLanguage, theme, setTheme } = usePreferences();
  const user = useCurrentUser();
  const { logout } = useAuth();
  const { resetDemo } = useFarmData();
  // Remounts the form so its draft restarts from the restored thresholds.
  const [formVersion, setFormVersion] = useState(0);

  return (
    <>
      <PageHeader title={t("nav.settings")} lede={t("settings.lede")} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <ThresholdForm key={formVersion} isReadOnly={!canEditThresholds(user)} />
        <div className="grid gap-4 max-lg:order-first">
          <Panel title={t("settings.display")}>
            <div className="grid justify-items-start gap-4">
              <div className="grid gap-1.5">
                <p className="text-sm font-medium">{t("settings.language")}</p>
                <Segmented
                  label={t("settings.language")} value={language} onChange={setLanguage}
                  options={[{ value: "fr", label: "Français" }, { value: "ar", label: "العربية" }]}
                />
              </div>
              <div className="grid gap-1.5">
                <p className="text-sm font-medium">{t("settings.theme")}</p>
                <Segmented
                  label={t("settings.theme")} value={theme} onChange={setTheme}
                  options={[{ value: "light", label: t("settings.light") }, { value: "dark", label: t("settings.dark") }]}
                />
              </div>
            </div>
          </Panel>
          <NotificationPanel />
          <Panel title={t("settings.account")}>
            <p className="font-medium">{user.firstName} {user.lastName}</p>
            <p className="text-sm text-muted-foreground"><bdi>{user.email}</bdi></p>
            <p className="mb-4 text-sm text-muted-foreground">{t(`role.${user.role}`)}</p>
            <Button variant="outline" onClick={logout}>{t("nav.logout")}</Button>
          </Panel>
          {canManageCentres(user) && <Panel title={t("settings.data")} hint={t("settings.dataHint")}>
            <Confirm
              trigger={<Button variant="outline">{t("settings.dataReset")}</Button>}
              title={t("settings.dataReset")} body={t("settings.dataHint")} action={t("settings.dataReset")}
              onConfirm={() => {
                resetDemo();
                setFormVersion((version) => version + 1);
                toast.success(t("settings.dataResetDone"));
              }}
            />
          </Panel>}
        </div>
      </div>
    </>
  );
}

function NotificationPanel() {
  const { t } = usePreferences();
  const [isEnabled, setIsEnabled] = usePersistentState(NOTIFY_KEY, false, isBoolean);
  const [isBlocked, setIsBlocked] = useState(false);

  const handleChange = async (checked: boolean) => {
    const isAllowed = checked && (await requestNotifications());
    setIsEnabled(isAllowed);
    setIsBlocked(checked && !isAllowed);
  };

  return (
    <Panel title={t("settings.notifications")}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <Label htmlFor="notify">{t("settings.notify")}</Label>
          <p className="mt-1.5 text-sm text-muted-foreground">{t("settings.notifyHint")}</p>
        </div>
        <Switch id="notify" checked={isEnabled} onCheckedChange={handleChange} />
      </div>
      {isBlocked && <p role="alert" className="mt-3 text-sm text-critical">{t("settings.notifyBlocked")}</p>}
    </Panel>
  );
}
