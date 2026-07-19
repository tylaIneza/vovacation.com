"use client";

import { motion } from "framer-motion";

const draw = {
  hidden: { pathLength: 0, opacity: 0 },
  visible: (delay: number) => ({
    pathLength: 1,
    opacity: 1,
    transition: { pathLength: { delay, duration: 0.7, ease: "easeInOut" as const }, opacity: { delay, duration: 0.2 } },
  }),
};

/** Animated mark for full-screen loading states (app/loading.tsx). */
export function LogoLoading({ className }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="VOVACATION is loading"
      className={className}
      initial="hidden"
      animate="visible"
    >
      <motion.path
        d="M12 10L24 36"
        stroke="#00A1DE"
        strokeWidth="5.5"
        strokeLinecap="round"
        variants={draw}
        custom={0}
      />
      <motion.path
        d="M36 10L24 36"
        stroke="#20603D"
        strokeWidth="5.5"
        strokeLinecap="round"
        variants={draw}
        custom={0.15}
      />
      <motion.path
        d="M15.5 24H32.5"
        stroke="#FAD201"
        strokeWidth="3.25"
        strokeLinecap="round"
        variants={draw}
        custom={0.35}
      />
      <motion.circle
        cx="24"
        cy="16.5"
        r="3"
        fill="#FAD201"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.55, duration: 0.3, ease: "backOut" }}
      />
    </motion.svg>
  );
}
