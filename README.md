Goal and scope
Build an app picker and editor for assigning a separate overlay profile to each desktop app. The first release should visually cover selected UI regions; it should not claim to delete or modify controls inside other applications. A masked control remains underneath unless we later add targeted input interception.

Functional requirements
Choose a target app: Show open apps with recognizable names/icons; identify each profile by executable/app identity, not window title. Let the user select an app to view or edit its overlay.
Keep profiles separate: Save a profile per app. Switching active apps shows only that app’s overlay; multiple windows from the same app share its profile.
Edit overlay layers: Add, select, move, resize, reorder, hide/show, and delete overlay elements. Provide undo/redo and a clear/disable-all action.
Mask UI visually: MVP supports rectangular solid-color masks with adjustable color/opacity. Later support blur or a captured-background patch for better blending. Store positions relative to the app’s content area so masks track window movement, resize, and DPI changes.
Draw and decorate: Retain freehand drawing and add simple shapes, text, and stick-man elements through a small palette.
Control input safely: Default to click-through. Use an obvious edit mode and escape/global shortcut to exit. Treat blocking clicks only inside masked areas as a later feature requiring region-specific hit-testing; the current whole-window click-through toggle cannot do that selectively.
Persist and recover: Save profiles across restarts; handle missing apps, closed windows, invalid saved data, and monitor changes without crashing or showing a mask on the wrong app.
Non-functional requirements
Responsive: Target active-app changes within 250 ms and keep overlay placement stable during normal window movement/resizing.
Smooth: Keep editor interactions responsive at 60 fps on a typical 1080p display; avoid needless full-screen redraws.
Non-invasive: Do not inject code into target apps or alter their process/UI tree. Fail closed by hiding the overlay if app identity or bounds are uncertain.
Private: Keep app identities, drawings, and any captured pixels local; never transmit screenshots.
Secure: Load only the app’s own trusted UI; keep Electron context isolation and Node integration disabled in the renderer.
Accessible: Keyboard-operable app picker/editor, visible focus, clear undo/disable controls, and reduced-motion support.
Maintainable: Keep platform-specific active-window/input handling behind a small boundary so Windows-first behavior can later be extended to macOS/Linux.
Architecture

Implementation plan
Foundation: Define stable app identity, app picker, profile schema, and window-content coordinate system; verify switching between two apps.
Mask editor MVP: Add layer list and rectangle create/move/resize/delete; persist separate profiles; implement solid-color masks and safe edit-mode exit.
Polish: Add colors/opacity, shapes, text/stick-man presets, undo/redo, transitions, and reduced-motion behavior.
Background blending: Evaluate window capture for blur/background patches, including capture permissions and avoiding capture of the overlay itself.
Selective input behavior: Prototype native/region hit-testing so masked regions can optionally block clicks while unmasked areas remain pass-through.
Hardening: Test app switching, multiple windows, minimization/closure, resizing, DPI/multiple monitors, restarts, and failure recovery; document platform limitations.
MVP acceptance checks
A user selects App A, creates a mask, switches to App B, and sees no App A mask.
Returning to App A restores its mask in the correct relative position after moving/resizing the window.
Masks persist after restart, and a global disable/escape action reliably removes the overlay.
