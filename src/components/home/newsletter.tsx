"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AnimatedSection } from "./animated-section";

export function Newsletter() {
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
      toast.success("You're subscribed — welcome to VOVACATION.");
    }, 400);
  }

  return (
    <section className="bg-primary-700">
      <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <AnimatedSection>
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Get deals before anyone else
          </h2>
          <p className="mx-auto mt-2 max-w-md text-white/85">
            Subscribe for exclusive offers and travel inspiration, straight to your inbox.
          </p>
          <form
            onSubmit={handleSubmit}
            className="mx-auto mt-6 flex max-w-md flex-col gap-3 sm:flex-row"
          >
            <Input
              type="email"
              required
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border-white/30 bg-white/10 text-white placeholder:text-white/60 focus-visible:ring-white/50"
            />
            <Button
              type="submit"
              disabled={submitting}
              className="bg-white text-primary-700 hover:bg-white/90"
            >
              {submitting ? "Subscribing…" : "Subscribe"}
            </Button>
          </form>
        </AnimatedSection>
      </div>
    </section>
  );
}
