"use client";

import { motion } from "framer-motion";
import { LogoIcons } from "@/components/shared/logos";

interface LoadingScreenProps {
  message?: string;
  progress?: number;
}

export const LoadingScreen = ({ message = "Loading editor...", progress }: LoadingScreenProps) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background">
      {/* Animated background gradient */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -inset-[10px] opacity-30">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-gradient-to-r from-violet-600 to-pink-600 rounded-full blur-[120px] animate-pulse" />
        </div>
      </div>

      {/* Logo with animation */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 mb-8"
      >
        <motion.div
          animate={{
            scale: [1, 1.1, 1],
            rotate: [0, 5, -5, 0]
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="w-20 h-20 flex items-center justify-center"
        >
          <LogoIcons.apex className="w-16 h-16" />
        </motion.div>
      </motion.div>

      {/* App name */}
      <motion.h1
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="text-2xl font-bold bg-gradient-to-r from-violet-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-4"
      >
        Apex Editor
      </motion.h1>

      {/* Loading bar */}
      <motion.div
        initial={{ width: 0, opacity: 0 }}
        animate={{ width: 200, opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.5 }}
        className="relative h-1 bg-white/10 rounded-full overflow-hidden mb-4"
      >
        {progress !== undefined ? (
          <motion.div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-violet-500 to-pink-500 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        ) : (
          <motion.div
            className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-violet-500 to-pink-500 rounded-full"
            animate={{ x: [-80, 280] }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeInOut"
            }}
          />
        )}
      </motion.div>

      {/* Message */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.5 }}
        className="text-sm text-muted-foreground"
      >
        {message}
      </motion.p>

      {/* Loading dots */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.5 }}
        className="flex gap-1 mt-2"
      >
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-violet-400"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{
              duration: 1,
              repeat: Infinity,
              delay: i * 0.2
            }}
          />
        ))}
      </motion.div>

      {/* Keyboard shortcuts hint */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1, duration: 0.5 }}
        className="absolute bottom-8 text-xs text-muted-foreground/50"
      >
        <p>Press <kbd className="px-1.5 py-0.5 bg-white/10 rounded text-[10px]">Space</kbd> to play/pause</p>
      </motion.div>
    </div>
  );
};

export default LoadingScreen;
