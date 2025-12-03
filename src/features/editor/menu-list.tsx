import { memo, useCallback } from "react";
import useLayoutStore from "./store/use-layout-store";
import { Icons } from "@/components/shared/icons";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle
} from "@/components/ui/drawer";
import { MenuItem } from "./menu-item/menu-item";
import { useIsLargeScreen } from "@/hooks/use-media-query";

// Define menu items configuration for better maintainability
const MENU_ITEMS = [
  {
    id: "uploads",
    icon: Icons.upload,
    label: "Uploads",
    ariaLabel: "Add and manage uploads"
  },
  {
    id: "texts",
    icon: Icons.type,
    label: "Texts",
    ariaLabel: "Add and edit text elements"
  },
  {
    id: "videos",
    icon: Icons.video,
    label: "Videos",
    ariaLabel: "Add and manage video content"
  },
  {
    id: "captions",
    icon: Icons.captions,
    label: "Captions",
    ariaLabel: "Add and edit captions"
  },
  {
    id: "images",
    icon: Icons.image,
    label: "Images",
    ariaLabel: "Add and manage images"
  },
  {
    id: "audios",
    icon: Icons.audio,
    label: "Audio",
    ariaLabel: "Add and manage audio content"
  },
  {
    id: "transitions",
    icon: Icons.transition, // Custom SVG for transitions
    label: "Transitions",
    ariaLabel: "Add transition effects"
  },
  {
    id: "ai-voice",
    icon: Icons.volume,
    label: "AI Voice",
    ariaLabel: "Generate AI voice from text"
  },
  {
    id: "multicam",
    icon: Icons.multicam,
    label: "Multi-Cam",
    ariaLabel: "Multi-camera editing"
  }
] as const;

// Memoized menu button component for better performance
const MenuButton = memo<{
  item: (typeof MENU_ITEMS)[number];
  isActive: boolean;
  onClick: (menuItem: string) => void;
}>(({ item, isActive, onClick }) => {
  const handleClick = useCallback(() => {
    onClick(item.id);
  }, [item.id, onClick]);

  const IconComponent = item.icon;

  return (
    <button
      onClick={handleClick}
      className={cn(
        "flex flex-col items-center justify-center gap-1 w-full py-2.5 px-1 rounded-lg transition-all duration-200",
        isActive
          ? "bg-violet-500/20 text-white border border-violet-500/30"
          : "text-muted-foreground hover:text-foreground hover:bg-white/5"
      )}
      aria-label={item.ariaLabel}
      aria-pressed={isActive}
    >
      {IconComponent ? <IconComponent width={18} height={18} /> : null}
      <span className="text-[10px] font-medium leading-none">{item.label}</span>
    </button>
  );
});

MenuButton.displayName = "MenuButton";

// Main MenuList component
function MenuList() {
  const {
    setActiveMenuItem,
    setShowMenuItem,
    activeMenuItem,
    showMenuItem,
    drawerOpen,
    setDrawerOpen
  } = useLayoutStore();

  const isLargeScreen = useIsLargeScreen();

  const handleMenuItemClick = useCallback(
    (menuItem: string) => {
      setActiveMenuItem(menuItem as any);
      // Use drawer on mobile, sidebar on desktop
      if (!isLargeScreen) {
        setDrawerOpen(true);
      } else {
        setShowMenuItem(true);
      }
    },
    [isLargeScreen, setActiveMenuItem, setDrawerOpen, setShowMenuItem]
  );

  const handleDrawerOpenChange = useCallback(
    (open: boolean) => {
      setDrawerOpen(open);
    },
    [setDrawerOpen]
  );

  return (
    <>
      <nav
        className="flex w-16 flex-col items-center gap-0.5 border-r border-border/30 py-3 px-1.5 bg-sidebar/80"
        role="toolbar"
        aria-label="Editor tools"
      >
        {MENU_ITEMS.map((item) => {
          const isActive =
            (drawerOpen && activeMenuItem === item.id) ||
            (showMenuItem && activeMenuItem === item.id);

          return (
            <MenuButton
              key={item.id}
              item={item}
              isActive={isActive}
              onClick={handleMenuItemClick}
            />
          );
        })}
      </nav>

      {/* Drawer only on mobile/tablet - conditionally mounted */}
      {!isLargeScreen && (
        <Drawer open={drawerOpen} onOpenChange={handleDrawerOpenChange}>
          <DrawerContent className="max-h-[80vh]">
            <DrawerHeader>
              <DrawerTitle className="capitalize">{activeMenuItem}</DrawerTitle>
            </DrawerHeader>
            <div className="flex-1 overflow-auto">
              <MenuItem />
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}

export default memo(MenuList);
