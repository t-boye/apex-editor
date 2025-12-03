import { useState, useEffect } from "react";

export function useMediaQuery(query: string): boolean {
  // Initialize with actual value if window is available (client-side)
  const getMatches = (query: string): boolean => {
    if (typeof window !== "undefined") {
      return window.matchMedia(query).matches;
    }
    return true; // Default to true (desktop) for SSR
  };

  const [matches, setMatches] = useState(() => getMatches(query));

  useEffect(() => {
    const media = window.matchMedia(query);

    // Set initial value
    setMatches(media.matches);

    // Create event listener
    const listener = (event: MediaQueryListEvent) => {
      setMatches(event.matches);
    };

    // Add listener
    media.addEventListener("change", listener);

    // Cleanup
    return () => media.removeEventListener("change", listener);
  }, [query]);

  return matches;
}

// Predefined breakpoint hooks
export function useIsLargeScreen(): boolean {
  return useMediaQuery("(min-width: 1024px)");
}

export function useIsMediumScreen(): boolean {
  return useMediaQuery("(min-width: 768px)");
}

export function useIsSmallScreen(): boolean {
  return useMediaQuery("(max-width: 767px)");
}
