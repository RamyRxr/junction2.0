"use client";

import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Field, TextField } from "@/components/common/field";
import { Logo } from "@/components/common/logo";
import { ThemeAndLanguage } from "@/components/shell/theme-and-language";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DEMO_ACCOUNTS } from "@/domain/seed";
import { useAuth } from "@/providers/auth";
import { usePreferences } from "@/providers/preferences";

export default function LoginPage() {
  const { t } = usePreferences();
  const { user, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isVisible, setIsVisible] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (user) router.replace("/");
  }, [user, router]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setHasFailed(!login(email, password));
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative flex flex-col overflow-hidden bg-deep px-6 py-6 text-deep-foreground sm:px-10 lg:py-10">
        <div className="relative z-10 flex items-center justify-between">
          <Logo />
          <ThemeAndLanguage />
        </div>
        <div className="relative z-10 my-10 max-w-xl lg:my-auto lg:pb-32">
          <h1 className="text-3xl leading-tight font-semibold sm:text-4xl lg:text-5xl lg:leading-[1.1] rtl:leading-snug">
            {t("login.headline")}
          </h1>
          <p className="mt-5 max-w-md text-lg text-deep-muted">{t("login.lede")}</p>
        </div>
        <p className="relative z-10 hidden text-sm text-deep-foreground lg:block">{t("login.origin")}</p>
        <svg
          aria-hidden="true" viewBox="0 0 800 260" preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 hidden h-1/3 w-full lg:block"
        >
          <path d="M0 70C130 20 260 20 400 70S670 120 800 70V260H0Z" fill="var(--deep-raised)" opacity=".55" />
          <path d="M0 130C130 85 260 85 400 130S670 175 800 130V260H0Z" fill="#12596a" opacity=".6" />
          <path d="M0 195C130 155 260 155 400 195S670 235 800 195V260H0Z" fill="#0c6a7c" opacity=".7" />
        </svg>
      </section>

      <main className="flex items-center px-6 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <h2 className="mb-6 text-2xl font-semibold">{t("login.title")}</h2>
          <form onSubmit={handleSubmit} className="grid gap-4">
            <TextField
              label={t("login.email")} type="email" autoComplete="username" required dir="ltr"
              value={email} onChange={(event) => setEmail(event.target.value)}
            />
            <Field label={t("login.password")}>
              {(aria) => (
                <div className="relative" dir="ltr">
                  <Input
                    {...aria} required className="pe-11" autoComplete="current-password"
                    type={isVisible ? "text" : "password"}
                    value={password} onChange={(event) => setPassword(event.target.value)}
                  />
                  <button
                    type="button" onClick={() => setIsVisible(!isVisible)}
                    aria-label={t(isVisible ? "login.hide" : "login.show")}
                    className="absolute inset-y-0 end-0 grid w-10 place-items-center rounded-md text-muted-foreground hover:text-foreground"
                  >
                    {isVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              )}
            </Field>
            {hasFailed && <p role="alert" className="text-sm font-medium text-critical">{t("login.error")}</p>}
            <Button type="submit" size="lg">{t("login.submit")}</Button>
          </form>

          <h3 className="mt-10 mb-3 text-sm text-muted-foreground">{t("login.demo")}</h3>
          <ul className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((account) => (
              <li key={account.id}>
                <button
                  type="button"
                  onClick={() => login(account.email, account.password)}
                  className="w-full rounded-lg border bg-card px-3 py-2.5 text-start transition-colors hover:border-primary"
                >
                  <span className="block text-sm font-medium">{t(`role.${account.role}`)}</span>
                  <span className="block text-sm text-muted-foreground">
                    {account.firstName} {account.lastName}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </main>
    </div>
  );
}
