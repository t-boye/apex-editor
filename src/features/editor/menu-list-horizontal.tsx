import useLayoutStore from "./store/use-layout-store";
import { Icons } from "@/components/shared/icons";
import { cn } from "@/lib/utils";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription
} from "@/components/ui/drawer";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { MenuItem } from "./menu-item/menu-item";
import { useIsLargeScreen } from "@/hooks/use-media-query";
import { Button } from "@/components/ui/button";

// Define menu item data structure
interface MenuItemData {
  id: string;
  label: string;
  icon: React.ComponentType<{ width?: number }>;
}

// Menu items configuration
const menuItems: MenuItemData[] = [
  {
    id: "uploads",
    label: "Upload",
    icon: Icons.upload
  },
  {
    id: "texts",
    label: "Text",
    icon: Icons.type
  },
  {
    id: "videos",
    label: "Video",
    icon: Icons.video
  },
  {
    id: "images",
    label: "Images",
    icon: Icons.image
  },
  {
    id: "audios",
    label: "Audio",
    icon: Icons.audio
  },
  {
    id: "captions",
    label: "Captions",
    icon: Icons.captions
  },
  {
    id: "transitions",
    label: "Effects",
    icon: Icons.transition
  }
];

// Reusable MenuButton component
interface MenuButtonProps {
  item: MenuItemData;
  isActive: boolean;
  onClick: () => void;
}

function MenuButton({ item, isActive, onClick }: MenuButtonProps) {
  const IconComponent = item.icon;
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-lg transition-all min-w-[60px]",
        isActive
          ? "bg-gradient-to-br from-violet-500/20 to-pink-500/20 text-white border border-violet-500/30"
          : "text-muted-foreground hover:text-foreground hover:bg-white/5"
      )}
    >
      {IconComponent && <IconComponent width={18} />}
      <span className="text-[10px] font-medium">{item.label}</span>
    </button>
  );
}

export default function MenuListHorizontal() {
  const {
    setActiveMenuItem,
    setShowMenuItem,
    activeMenuItem,
    showMenuItem,
    drawerOpen,
    setDrawerOpen
  } = useLayoutStore();

  const isLargeScreen = useIsLargeScreen();

  const handleMenuItemClick = (menuItem: string) => {
    setActiveMenuItem(menuItem as any);
    // Use drawer on mobile, sidebar on desktop
    if (!isLargeScreen) {
      setDrawerOpen(true);
    } else {
      setShowMenuItem(true);
    }
  };

  const isMenuItemActive = (itemId: string) => {
    return (
      (drawerOpen && activeMenuItem === itemId) ||
      (showMenuItem && activeMenuItem === itemId)
    );
  };

  return (
    <>
      <div className="flex h-16 items-center border-t border-border/30 bg-sidebar/80 backdrop-blur-sm">
        <ScrollArea className="w-full">
          <div className="flex items-center justify-start gap-1 min-w-max px-2">
            {menuItems.map((item) => (
              <MenuButton
                key={item.id}
                item={item}
                isActive={isMenuItemActive(item.id)}
                onClick={() => handleMenuItemClick(item.id)}
              />
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </div>

      {/* Drawer only on mobile/tablet - conditionally mounted */}
      {!isLargeScreen && (
        <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
          <DrawerContent className="max-h-[80vh] min-h-[340px] mt-0">
            <VisuallyHidden>
              <DrawerHeader>
                <DrawerTitle>Menu Options</DrawerTitle>
                <DrawerDescription>
                  Select from available menu options
                </DrawerDescription>
              </DrawerHeader>
            </VisuallyHidden>

            <div className="flex-1">
              <MenuItem />
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}
