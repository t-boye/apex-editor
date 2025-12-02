"use client";

interface LoadingScreenProps {
  message?: string;
  progress?: number;
}

export const LoadingScreen = ({ message = "Loading...", progress }: LoadingScreenProps) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0a0a0a]">
      {/* Simple spinner */}
      <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin mb-4" />

      {/* Progress bar (if provided) */}
      {progress !== undefined && (
        <div className="w-48 h-1 bg-white/10 rounded-full overflow-hidden mb-3">
          <div
            className="h-full bg-white/80 rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {/* Message */}
      <p className="text-sm text-white/50">{message}</p>
    </div>
  );
};

export default LoadingScreen;
