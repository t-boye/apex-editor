"use client";
import Timeline from "./timeline";
import useStore from "./store/use-store";
import Navbar from "./navbar";
import useTimelineEvents from "./hooks/use-timeline-events";
import useKeyboardShortcuts from "./hooks/use-keyboard-shortcuts";
import Scene from "./scene";
import { SceneRef } from "./scene/scene.types";
import StateManager, { DESIGN_LOAD } from "@designcombo/state";
import { useEffect, useRef, useState } from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { ImperativePanelHandle } from "react-resizable-panels";
import { getCompactFontData, loadFonts } from "./utils/fonts";
import { SECONDARY_FONT, SECONDARY_FONT_URL } from "./constants/constants";
import MenuList from "./menu-list";
import { MenuItem } from "./menu-item";
import { ControlItem } from "./control-item";
import CropModal from "./crop-modal/crop-modal";
import useDataState from "./store/use-data-state";
import { FONTS } from "./data/fonts";
import FloatingControl from "./control-item/floating-controls/floating-control";
import { useSceneStore } from "@/store/use-scene-store";
import { dispatch } from "@designcombo/events";
import MenuListHorizontal from "./menu-list-horizontal";
import { useIsLargeScreen } from "@/hooks/use-media-query";
import { ITrackItem } from "@designcombo/types";
import useLayoutStore from "./store/use-layout-store";
import usePanelStore from "./store/use-panel-store";
import ControlItemHorizontal from "./control-item-horizontal";
import { design } from "./mock";
import LoadingScreen from "./components/loading-screen";
import { HiddenPanelIndicator } from "./components/panel-toolbar";

const stateManager = new StateManager({
  size: {
    width: 1080,
    height: 1920,
  },
});

const Editor = ({ tempId, id }: { tempId?: string; id?: string }) => {
  const [projectName, setProjectName] = useState<string>("Untitled video");
  const { scene } = useSceneStore();
  const timelinePanelRef = useRef<ImperativePanelHandle>(null);
  const sceneRef = useRef<SceneRef>(null);
  const { timeline, playerRef } = useStore();
  const { activeIds, trackItemsMap, transitionsMap } = useStore();
  const [loaded, setLoaded] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState("Initializing editor...");
  const [trackItem, setTrackItem] = useState<ITrackItem | null>(null);
  const {
    setTrackItem: setLayoutTrackItem,
    setFloatingControl,
    setLabelControlItem,
    setTypeControlItem,
  } = useLayoutStore();
  const { panels } = usePanelStore();
  const isLargeScreen = useIsLargeScreen();

  // Enable keyboard shortcuts
  useKeyboardShortcuts();
  useTimelineEvents();

  const { setCompactFonts, setFonts } = useDataState();

  useEffect(() => {
    setLoadingMessage("Loading design...");
    dispatch(DESIGN_LOAD, { payload: design });
  }, []);

  useEffect(() => {
    setLoadingMessage("Loading fonts...");
    setCompactFonts(getCompactFontData(FONTS));
    setFonts(FONTS);
  }, []);

  useEffect(() => {
    loadFonts([
      {
        name: SECONDARY_FONT,
        url: SECONDARY_FONT_URL,
      },
    ]);
  }, []);

  useEffect(() => {
    const screenHeight = window.innerHeight;
    const desiredHeight = 300;
    const percentage = (desiredHeight / screenHeight) * 100;
    timelinePanelRef.current?.resize(percentage);
  }, []);

  const handleTimelineResize = () => {
    const timelineContainer = document.getElementById("timeline-container");
    if (!timelineContainer) return;

    timeline?.resize(
      {
        height: timelineContainer.clientHeight - 90,
        width: timelineContainer.clientWidth - 40,
      },
      {
        force: true,
      },
    );

    // Trigger zoom recalculation when timeline is resized
    setTimeout(() => {
      sceneRef.current?.recalculateZoom();
    }, 100);
  };

  useEffect(() => {
    const onResize = () => handleTimelineResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [timeline]);

  useEffect(() => {
    if (activeIds.length === 1) {
      const [id] = activeIds;
      const trackItem = trackItemsMap[id];
      if (trackItem) {
        setTrackItem(trackItem);
        setLayoutTrackItem(trackItem);
      } else console.log(transitionsMap[id]);
    } else {
      setTrackItem(null);
      setLayoutTrackItem(null);
    }
  }, [activeIds, trackItemsMap]);

  useEffect(() => {
    setFloatingControl("");
    setLabelControlItem("");
    setTypeControlItem("");
  }, [isLargeScreen]);

  useEffect(() => {
    setLoaded(true);
    // Simulate loading time for a smoother experience
    const timer = setTimeout(() => {
      setInitialLoading(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  // Show loading screen
  if (initialLoading) {
    return <LoadingScreen message={loadingMessage} />;
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background">
      <Navbar
        projectName={projectName}
        user={null}
        stateManager={stateManager}
        setProjectName={setProjectName}
      />
      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar - Desktop only */}
        {isLargeScreen && panels.leftSidebar?.visible && (
          <div className="bg-sidebar flex flex-none border-r border-border/40 h-[calc(100vh-48px)] shadow-lg">
            <MenuList />
            {panels.menuItem?.visible && <MenuItem />}
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <ResizablePanelGroup style={{ flex: 1 }} direction="vertical">
            {/* Preview/Scene Panel */}
            <ResizablePanel className="relative min-h-[200px]" defaultSize={70}>
              <FloatingControl />
              <div className="flex h-full w-full">
                <div className="relative flex-1 overflow-hidden bg-background/50">
                  <CropModal />
                  <Scene ref={sceneRef} stateManager={stateManager} />
                </div>
              </div>
            </ResizablePanel>

            {/* Resizable Handle with better styling */}
            {panels.timeline?.visible && (
              <ResizableHandle className="h-2 bg-border/30 hover:bg-primary/30 transition-colors" />
            )}

            {/* Timeline Panel */}
            {panels.timeline?.visible && (
              <ResizablePanel
                className="min-h-[120px] bg-sidebar/50"
                ref={timelinePanelRef}
                defaultSize={30}
                onResize={handleTimelineResize}
              >
                {playerRef && <Timeline stateManager={stateManager} />}
              </ResizablePanel>
            )}
          </ResizablePanelGroup>

          {/* Mobile Bottom Menu */}
          {!isLargeScreen && !trackItem && loaded && <MenuListHorizontal />}
          {!isLargeScreen && trackItem && <ControlItemHorizontal />}
        </div>

        {/* Right Panel - Properties (Desktop only) */}
        {isLargeScreen && panels.rightSidebar?.visible && <ControlItem />}
      </div>

      {/* Hidden Panel Indicators */}
      <HiddenPanelIndicator />
    </div>
  );
};

export default Editor;
