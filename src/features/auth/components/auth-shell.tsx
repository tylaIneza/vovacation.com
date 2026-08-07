"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  Building2,
  Globe2,
  HeadphonesIcon,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AuthSwitchBanner } from "./auth-switch-banner";

const HERO_IMAGE_SRC = "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,w_1600/beach";

// Icon components can't cross the Server -> Client boundary as props (they're
// function references, not serializable data), so callers pass a name and we
// resolve it to the real component here, on the client side of that boundary.
const ICONS = {
  BadgeCheck,
  Building2,
  Globe2,
  HeadphonesIcon,
  ShieldCheck,
  UserRound,
} satisfies Record<string, LucideIcon>;

export type AuthShellIconName = keyof typeof ICONS;

export interface AuthShellHighlight {
  icon: AuthShellIconName;
  text: string;
}

export interface AuthShellSwitch {
  href: string;
  icon: AuthShellIconName;
  prompt: string;
  action: string;
}

interface AuthShellProps {
  headline: string;
  subtitle: string;
  highlights: AuthShellHighlight[];
  switchTo: AuthShellSwitch;
  children: React.ReactNode;
}

export function AuthShell({ headline, subtitle, highlights, switchTo, children }: AuthShellProps) {
  const SwitchIcon = ICONS[switchTo.icon];
  return (
    <div className="min-h-screen bg-background lg:grid lg:h-screen lg:grid-cols-[45%_55%]">
      <div className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <Image
          src={HERO_IMAGE_SRC}
          alt=""
          fill
          priority
          sizes="45vw"
          className="object-cover"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-primary-900/90 via-primary-900/55 to-primary-900/20"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-gold-300/15 blur-3xl"
        />

        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative"
        >
          <Link href="/">
            <Logo tone="light" />
          </Link>
        </motion.div>

        <div className="relative">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="max-w-md"
          >
            <h2 className="font-display text-3xl font-bold text-white xl:text-4xl">{headline}</h2>
            <p className="mt-3 text-white/85">{subtitle}</p>
          </motion.div>

          <div className="mt-6 flex flex-wrap gap-2">
            {highlights.map(({ icon, text }, index) => {
              const Icon = ICONS[icon];
              return (
                <motion.span
                  key={text}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.2 + index * 0.08 }}
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-2 text-sm font-medium text-white backdrop-blur-sm"
                >
                  <Icon className="h-4 w-4 text-gold-300" />
                  {text}
                </motion.span>
              );
            })}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.45 }}
          >
            <AuthSwitchBanner
              href={switchTo.href}
              icon={SwitchIcon}
              prompt={switchTo.prompt}
              action={switchTo.action}
              tone="light"
              className="mt-6 max-w-full"
            />
          </motion.div>
        </div>

        <p className="relative text-xs text-white/60">
          © {new Date().getFullYear()} VOVACATION. All rights reserved.
        </p>
      </div>

      <main
        id="main-content"
        className="relative flex flex-col items-center justify-center overflow-y-auto px-4 py-8 sm:px-6 lg:h-screen"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute top-16 right-8 hidden h-64 w-64 rounded-full bg-primary-200/40 blur-3xl lg:block"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-10 left-8 hidden h-64 w-64 rounded-full bg-gold-200/30 blur-3xl lg:block"
        />

        <div className="relative -mx-4 -mt-8 mb-6 h-40 w-[calc(100%+2rem)] overflow-hidden sm:-mx-6 sm:-mt-8 sm:h-48 sm:w-[calc(100%+3rem)] lg:hidden">
          <Image src={HERO_IMAGE_SRC} alt="" fill sizes="100vw" className="object-cover" />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-primary-900/85 via-primary-900/25 to-transparent"
          />
          <Link href="/" className="absolute bottom-4 left-4">
            <Logo tone="light" />
          </Link>
        </div>

        <div className="relative w-full max-w-md">
          <AuthSwitchBanner
            href={switchTo.href}
            icon={SwitchIcon}
            prompt={switchTo.prompt}
            action={switchTo.action}
            tone="default"
            className="mb-4 w-full justify-center text-center lg:hidden"
          />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="rounded-[20px] border border-white/60 bg-white/85 p-6 shadow-2xl shadow-primary-900/10 backdrop-blur-xl sm:p-8"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
