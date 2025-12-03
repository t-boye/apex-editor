export const PLAYER_PREFIX = "player";
export const PLAYER_PLAY = `${PLAYER_PREFIX}:play`;
export const PLAYER_PAUSE = `${PLAYER_PREFIX}:pause`;
export const PLAYER_SEEK = `${PLAYER_PREFIX}:seek`;
export const PLAYER_SEEK_TO = `${PLAYER_PREFIX}:seekTo`;
export const PLAYER_SEEK_BY = `${PLAYER_PREFIX}:seekBy`;
export const PLAYER_TOGGLE_PLAY = `${PLAYER_PREFIX}:togglePlay`;
export const PLAYER_FRAME_STEP = `${PLAYER_PREFIX}:frameStep`;
export const PLAYER_SET_SPEED = `${PLAYER_PREFIX}:setSpeed`;

// Tool events
export const TOOL_PREFIX = "tool";
export const TOOL_CHANGE = `${TOOL_PREFIX}:change`;
export const TOOL_SNAP_TOGGLE = `${TOOL_PREFIX}:snapToggle`;

// Timeline events
export const TIMELINE_PREFIX = "timeline";
export const TIMELINE_RIPPLE_DELETE = `${TIMELINE_PREFIX}:rippleDelete`;
export const TIMELINE_NUDGE = `${TIMELINE_PREFIX}:nudge`;
export const TIMELINE_ZOOM_IN = `${TIMELINE_PREFIX}:zoomIn`;
export const TIMELINE_ZOOM_OUT = `${TIMELINE_PREFIX}:zoomOut`;
export const TIMELINE_FIT_VIEW = `${TIMELINE_PREFIX}:fitView`;

// Marker events
export const MARKER_PREFIX = "marker";
export const MARKER_ADD = `${MARKER_PREFIX}:add`;
export const MARKER_REMOVE = `${MARKER_PREFIX}:remove`;
export const MARKER_GOTO_NEXT = `${MARKER_PREFIX}:gotoNext`;
export const MARKER_GOTO_PREV = `${MARKER_PREFIX}:gotoPrev`;
