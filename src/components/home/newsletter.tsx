"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AnimatedSection } from "./animated-section";
import { useTranslations } from "@/hooks/use-translations";

export function Newsletter() {
  const t = useTranslations();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!email) return;

    setSubmitting(true);
    // Email delivery isn't wired up yet — acknowledge the signup for now.
    console.info(`[newsletter] subscribe: ${email}`);
    window.setTimeout(() => {
      setSubmitting(false);
      setEmail("");
      toast.success(t.home.newsletter.successToast);
    }, 400);
  }

  return (
    <section className="bg-primary-700">
      <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <AnimatedSection>
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            {t.home.newsletter.title}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-white/85">{t.home.newsletter.subtitle}</p>
          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row"
          >
            <Input
              type="email"
              required
              aria-label={t.home.newsletter.placeholder}
              placeholder={t.home.newsletter.placeholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border-white/30 bg-white/10 text-white placeholder:text-white/60 focus-visible:ring-white/50"
            />
            <Button
              type="submit"
              disabled={submitting}
              className="bg-white text-primary-700 hover:bg-white/90"
            >
              {submitting ? t.home.newsletter.subscribing : t.home.newsletter.subscribe}
            </Button>
          </form>
        </AnimatedSection>
      </div>
    </section>
  );
}
