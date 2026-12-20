import { useCallback, useEffect, useRef, useState } from "react";
import { Board } from "@/components/Board";
import { ExportMenu } from "@/components/ExportMenu";
import { IconPicker } from "@/components/IconPicker";
import { ShortcutsHelp } from "@/components/ShortcutsHelp";
import { TabBar } from "@/components/TabBar";
import { ToolbarButton } from "@/components/ToolbarButton";
import { useFullscreen } from "@/hooks/useFullscreen";
import { useShortcuts } from "@/hooks/useShortcuts";
import { useTabs } from "@/hooks/useTabs";
import { exportBoard } from "@/utils/exporter";
import { insertIcon } from "@/utils/insertIcon";

export default function Editor() {
  const { tabs, activeId, ready, setActiveId, addTab, closeTab, renameTab } = useTabs();
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen();
  const [iconsOpen, setIconsOpen] = useState(false);
  const [gridOn, setGridOn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showProps, setShowProps] = useState(false); // side properties panel, off by default
  const [textSelected, setTextSelected] = useState(false);
  const [showToolbar, setShowToolbar] = useState(false); // top drawing toolbar, off by default
  const apiRef = useRef(null);
  const menuRef = useRef(null);

  const openIcons = useCallback(() => {
    setMenuOpen(false);
    setIconsOpen(true);
  }, []);
  const closeIcons = useCallback(() => setIconsOpen(false), []);

  useShortcuts(apiRef, { enabled: !iconsOpen, onOpenIcons: openIcons });

  // close the menu when clicking outside it
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [menuOpen]);

  const handleApi = useCallback((api) => {
    apiRef.current = api;
  }, []);

  const handleExport = useCallback(
    async (format) => {
      if (!apiRef.current) return;
      const name = tabs.find((tab) => tab.id === activeId)?.name ?? "diagram";
      await exportBoard(apiRef.current, format, name);
    },
    [tabs, activeId]
  );

  const handlePick = useCallback((icon) => {
    if (apiRef.current) insertIcon(apiRef.current, icon);
    setIconsOpen(false);
  }, []);

  const toggleGrid = useCallback(() => {
    apiRef.current?.updateScene({ appState: { gridModeEnabled: !gridOn } });
  }, [gridOn]);

  const openLibrary = useCallback(() => {
    setMenuOpen(false);
    apiRef.current?.toggleSidebar({ name: "default", tab: "library" });
  }, []);

  if (!ready) return null;

  return (
    <div
      className={`flex h-full flex-col ${showProps || textSelected ? "" : "hide-props"} ${
        showToolbar ? "" : "hide-toolbar"
      }`}
    >
      <header className="flex items-center justify-between gap-3 border-b border-gray-200 bg-gray-100 px-2 py-1.5">
        <TabBar
          tabs={tabs}
          activeId={activeId}
          onSelect={setActiveId}
          onAdd={addTab}
          onClose={closeTab}
          onRename={renameTab}
        />

        <div ref={menuRef} className="relative shrink-0">
          <ToolbarButton active={menuOpen} onClick={() => setMenuOpen((v) => !v)} title="Menu">
            ☰ Menu
          </ToolbarButton>

          {menuOpen && (
            <div className="absolute right-0 top-full z-50 mt-1 flex w-64 flex-col gap-2 rounded-lg border border-gray-200 bg-white p-3 shadow-lg">
              <ToolbarButton onClick={openIcons} title="Search and insert icons (press /)">
                Icons <kbd className="ml-1 text-gray-400">/</kbd>
              </ToolbarButton>
              <ToolbarButton onClick={openLibrary} title="Open the shapes library">
                Library
              </ToolbarButton>
              <ToolbarButton active={gridOn} onClick={toggleGrid} title="Toggle canvas grid">
                Grid
              </ToolbarButton>
              <ToolbarButton
                active={showToolbar}
                onClick={() => setShowToolbar((v) => !v)}
                title="Show / hide the drawing toolbar"
              >
                Drawing toolbar
              </ToolbarButton>
              <ToolbarButton
                active={showProps}
                onClick={() => setShowProps((v) => !v)}
                title="Show / hide the properties side panel"
              >
                Properties panel
              </ToolbarButton>
              <ToolbarButton onClick={toggleFullscreen} title="Toggle full screen">
                {isFullscreen ? "Exit full screen" : "Full screen"}
              </ToolbarButton>
              <ShortcutsHelp />
              <ExportMenu onExport={handleExport} />
            </div>
          )}
        </div>
      </header>
      <main className="min-h-0 flex-1">
        <Board
          key={activeId}
          tabId={activeId}
          onApi={handleApi}
          onGridChange={setGridOn}
          onTextSelection={setTextSelected}
        />
      </main>
      <IconPicker open={iconsOpen} onClose={closeIcons} onPick={handlePick} />
    </div>
  );
}
