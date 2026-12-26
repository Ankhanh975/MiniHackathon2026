# Focus Score

*Software Specification Document, version 3, 26 December 2026*

## Introduction

Focus Score (working title) is a Windows desktop app that turns studying into an incremental game. Every productive action on the computer earns gold, which is the score shown on top of the screen. Working without a break raises a multiplier that makes each action worth more. The user spends gold on power-ups in a shop, which make the gold grow faster.

There is no opponent, no time limit, no pausing and no way to lose. The app measures activity, so a lot of gold means the user stayed active in productive apps. It does not prove that a piece of work was finished.

Values and rules marked (proposed) are starting points to confirm or tune. Everything still undecided is listed under Open items.

### Users

The app is for students who work alone on a Windows computer and are easily pulled away by social media. Each person plays solo.

### Scope

The first version includes:

- Gold that grows with productive activity across the computer
- Combos that raise a multiplier, which falls again when the user is idle or doomscrolling
- A shop where gold buys power-ups
- An on-screen overlay in pixel art with the gold, the combo and the multiplier
- Lists of productive and distracting apps and sites that the user can edit
- A daily streak (proposed)

The first version leaves out:

- Opponents, time limits, pauses, and winning or losing
- Task lists and checking of finished work
- Accounts, leaderboards and online sync
- macOS, Linux and phones
- Blocking or closing distracting apps

### Terms

| Term | Meaning |
| --- | --- |
| Counted action | A word, shortcut, click, reading movement or scroll made in a productive app. |
| Gold | The score and the currency. Actions earn it, and the shop takes it. Idling never lowers it. |
| Multiplier | The number that the gold of each action is multiplied by. It is never lower than 1.0. |
| Combo | The number of counted actions since the last reset. |
| Power-up | A permanent improvement bought with gold in the shop. |
| Focused | A productive app is active and the last counted action was less than 10 seconds ago (proposed). |
| Idle | No counted action for 10 seconds (proposed). |
| Productive app | An app or site where actions earn gold. |
| Distracting app | An app or site used for doomscrolling, such as social media. It lowers the multiplier while it is active. |
| Neutral app | Any other app. Actions in it do not count, so the user becomes idle after 10 seconds. |

## User flow

### Main flow

![Figure 1. Main user flow](<Software_Specification_Document_images/figure-1.png>)

*Figure 1. Main user flow. After buying a power-up, the user continues working and the loop repeats.*

### First start

1. The app explains in plain words what it detects and asks for consent.
2. The user checks the starting lists of productive and distracting apps and sites.
3. The overlay appears with 0 gold and a multiplier of 1.0. The app starts counting.

### Working

- The user works as usual in productive apps. Each counted action earns gold and adds 1 to the combo.
- A small effect shows the gold earned. The overlay shows the gold, the combo and the multiplier.
- The user can allow YouTube, for example to watch a lecture. While an allowed video is active, the combo and the multiplier stay as they are, and no gold is earned (proposed).

### Idling and doomscrolling

- If the user stops working or opens a distracting app, the multiplier starts to fall step by step until it reaches 1.0.
- If the user stays away for a set time, the combo resets to 0. Returning to work before that continues the combo, and the multiplier rises again from its current value.
- The gold already earned is never taken away.

### Buying power-ups

1. The overlay shows a small sign when a power-up is affordable.
2. The user opens the shop from the tray icon or with Ctrl+Shift+Space.
3. The user picks a power-up. Its price is taken from the gold, and its effect starts at once.

### Closing the app

The game runs whenever the user works, so there is nothing to start, pause or finish. Closing the app from the tray icon stops all detection. The gold and power-ups are saved, and the combo and multiplier start again from 0 and 1.0 next time.

## Game rules

### Actions that earn gold

Actions count only while a productive app is active. The base gold values are proposed.

| Action | How it is recognized | Base gold |
| --- | --- | --- |
| Word typed | Letters followed by a space, Enter or punctuation | 3 |
| Keyboard shortcut | A key pressed together with Ctrl or Alt, such as Ctrl+S | 4 |
| Click | A mouse click | 1 |
| Reading | Slow, mostly horizontal pointer movement, as when following a line of text | 2 |
| Scrolling | A scroll movement, counted at most once per second | 1 |

### Combo and multiplier

Every counted action adds 1 to the combo. The multiplier starts at 1.0 and rises by 0.1 for every 10 counted actions, with no upper limit (proposed). The more actions the user does, the more gold each action earns.

Gold for one action = (base gold + power-ups for that action) × multiplier × Gold Rush bonus × repeat factor.

Example: a keyboard shortcut at a multiplier of 1.3 with no power-ups earns 4 × 1.3 = 5.2 gold. With a Gold Rush bonus of 20%, it earns 6.24 gold. Fractions are kept, and the display is rounded down.

### Shop and power-ups

The shop sells power-ups for gold. They are permanent and can be bought many times. Each level costs 1.5 times the level before it. The power-ups, effects and prices are proposed.

| Power-up | Effect of each level | First price |
| --- | --- | --- |
| Strong Words | Each word earns 1 more base gold | 100 |
| Sharp Shortcuts | Each shortcut earns 1 more base gold | 100 |
| Careful Reader | Each reading movement earns 1 more base gold | 150 |
| Auto Gold | 1 gold per second while focused, not affected by the multiplier | 250 |
| Steady Hands | The multiplier starts to fall 1 second later when the user stops, up to 10 levels | 300 |
| Gold Rush | Every action earns 10% more gold | 1,000 |

### Key mashing

Repeating the same input is worth less each time (all values proposed):

- After 3 identical keys, shortcuts or clicks in the same spot, each further repeat earns half the gold of the one before.
- Holding a key down counts as one press.
- A word needs at least 2 different letters.
- Base gold is capped at 10 per second, before power-ups and the multiplier are applied.

### When the multiplier falls

The multiplier falls by 0.1 per second and stops at 1.0. The combo resets to 0 after 60 seconds away from work. Both times are proposed.

| Situation | Multiplier | Combo | Gold |
| --- | --- | --- | --- |
| No action for 10 seconds | Starts to fall | Kept for now | No new gold |
| No action for 60 seconds | Keeps falling to 1.0 | Resets to 0 | No new gold |
| Facebook, Instagram, YouTube or another distracting app is active | Starts to fall at once | Resets to 0 after 60 seconds | No new gold |
| A neutral app is active | Starts to fall after 10 seconds | Resets to 0 after 60 seconds | No new gold |

### Streak

A day counts toward the streak when the user earns at least 1,000 gold that day (proposed). Missing a day sets the streak back to 0 but does not change the gold or the power-ups.

## System design

### Technology

The app is built with Electron. The main process runs the tracking and the game rules. Separate windows show the overlay and the control panel. The repository already contains a transparent click-through overlay and active app detection with the get-windows package, checked every 250 ms.

Electron cannot see typing or clicks in other apps by itself. The repository uses a Python script with pywin32 that reports key presses and multiple clicks. It does not yet report shortcuts, words, single clicks, pointer movement or scrolling, so it must be extended or replaced. One possible replacement is the uiohook-napi package.

### Subsystems

![Figure 2. Subsystems and the data that passes between them](<Software_Specification_Document_images/figure-2.png>)

*Figure 2. Subsystems and the data that passes between them*

| Subsystem | Responsibility | In the repository today |
| --- | --- | --- |
| Input Monitor | Receives keyboard, click, pointer and scroll events from Windows while the app is running. | Partly: key presses and multiple clicks |
| Action Classifier | Turns raw events into words, shortcuts, clicks, reading and scrolling. Discards the keys. | No |
| App Tracker | Finds the active app or site and labels it productive, distracting or neutral. | Partly: finds the active app |
| Gold Engine | Calculates gold from actions, power-ups and the repeat rule. Raises and lowers the multiplier and resets the combo. | Partly: XP effects for multiple clicks |
| Shop | Keeps the list of power-ups, their prices and levels, and handles buying. | No |
| Game Manager | Holds the gold, power-ups and streak, and passes changes to the windows. | No |
| Local Store | Saves settings and progress. | No |
| Overlay | Draws the gold, combo, multiplier and effects. Lets clicks pass through. | Partly: transparent window and click effects |
| Control Panel | Shows the shop, statistics, lists and settings. Includes the tray icon. | No |

### Game states

![Figure 3. Game states and the events that change them](<Software_Specification_Document_images/figure-3.png>)

*Figure 3. Game states and the events that change them*

The app can be closed from every state. A distracting app also changes Idle to Doomscrolling. In both of these states the combo resets after 60 seconds.

### From one action to gold

![Figure 4. What happens when the user types a word](<Software_Specification_Document_images/figure-4.png>)

*Figure 4. What happens when the user types a word*

### Saved data

All data is stored in one local folder on the user's computer.

| Record | What it contains | Connected to |
| --- | --- | --- |
| Profile | Gold, total gold earned, current streak and best multiplier | Owns all other records |
| Owned power-up | Power-up name and level | One power-up in the shop |
| Power-up | Name, effect, first price, price growth and highest level | Defined in the settings file |
| Daily statistics | Date, gold earned, actions by type and focused time | One record per day |
| App rule | App or site name, category, and whether it came from the starting list or the user | Used by the App Tracker |

*Figure 5. Data model*

### Recognizing sites

On Windows, get-windows gives the app name and window title but not the web address. The app therefore recognizes sites by the title of the active browser tab. It compares the site name at the end of the title, so a Google Doc called "YouTube essay" is not treated as YouTube. Pages that do not show their site name will be missed. A browser extension could fix this later.

## Screens

The pixel art style applies to every screen.

| Screen | What it contains |
| --- | --- |
| Overlay | Gold, combo, multiplier, gold effects, a sign for affordable power-ups, and a warning while the multiplier is falling. |
| Shop | Each power-up with its level, effect, price and Buy button. |
| Statistics | Gold earned today and in total, best multiplier, streak and actions by type. |
| App lists | Productive and distracting apps and sites, with add and remove, and the option to allow YouTube. |
| Settings | Overlay position, hotkeys, reduced animation and deleting all data. |
| First start | A plain explanation of what the app detects, and consent. |

## Functional requirements

Must is needed for the first working version. Should is wanted if time allows. Could is for later.

### Activity and gold

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-1 | The app detects words typed, keyboard shortcuts, clicks and scrolling in productive apps. | Must |
| FR-2 | The app treats slow, mostly horizontal pointer movement in a productive app as reading. | Must |
| FR-3 | Each counted action earns gold according to the game rules. | Must |
| FR-4 | Gold is both the score and the currency of the shop. | Must |
| FR-5 | Gold goes down only when the user buys something. | Must |
| FR-6 | Actions in apps that are not marked as productive earn no gold. | Must |
| FR-7 | The app checks that there is text under the pointer before counting movement as reading. | Could |

### Combo and multiplier

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-8 | The more actions the user does in a row, the higher the multiplier and the gold per action. | Must |
| FR-9 | While the user is idle or doomscrolling, the multiplier falls step by step until it reaches 1.0. | Must |
| FR-10 | The combo resets to 0 after a set time of idling or doomscrolling. | Must |
| FR-11 | Repeated identical input earns less gold, and base gold per second is capped. | Must |

### Shop

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-12 | The user can buy power-ups with gold in a shop. | Must |
| FR-13 | The shop refuses a purchase when there is not enough gold. | Must |
| FR-14 | Each level of a power-up costs more than the one before. | Must |
| FR-15 | Power-ups are permanent and take effect at once. | Must |
| FR-16 | One power-up gives automatic gold while the user is focused (proposed). | Should |
| FR-17 | The overlay shows when a power-up is affordable. | Should |

### Apps and sites

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-18 | The app notices when a distracting app or site is active. | Must |
| FR-19 | The game has no pauses and no time limits. It runs whenever the app is open. | Must |
| FR-20 | YouTube is distracting by default. The user can allow it, which keeps the combo and multiplier unchanged while it is active (proposed). | Must |
| FR-21 | The app comes with starting lists. Productive examples are Word, Google Docs, VS Code and PDF readers. Distracting examples are Facebook, Instagram and YouTube. | Must |
| FR-22 | The user can add and remove entries in both lists. | Must |
| FR-23 | Closing the app stops all detection. | Must |

### Overlay and statistics

| ID | Requirement | Priority |
| --- | --- | --- |
| FR-24 | The overlay shows the gold, combo and multiplier. | Must |
| FR-25 | The overlay stays on top of other windows, and clicks pass through it. | Must |
| FR-26 | A visible effect shows the gold earned, and it grows with the multiplier. | Must |
| FR-27 | Large numbers are shortened, such as 1.2K and 3.4M. | Must |
| FR-28 | The user can choose the screen and corner of the overlay. | Should |
| FR-29 | The app tracks a daily streak and shows daily statistics (proposed). | Should |

## Non-functional requirements

The number targets are proposed.

| ID | Area | Requirement |
| --- | --- | --- |
| NFR-1 | Privacy | The app never stores or sends what the user types. Keys are processed in memory and discarded. Only counts, timings and game progress are saved. |
| NFR-2 | Privacy | The app works offline, and no data leaves the computer. |
| NFR-3 | Transparency | On first start, the app explains what it detects and asks for consent. The tray icon always shows that the app is running. |
| NFR-4 | Speed | Gold appears within 100 ms of the action. A change of app is noticed within 500 ms. |
| NFR-5 | Performance | The app uses less than 5% of the processor and 300 MB of memory on a typical student laptop. |
| NFR-6 | Reliability | Progress is saved every 10 seconds and after every purchase, so a crash loses at most 10 seconds. |
| NFR-7 | Accuracy | The gold stays correct up to at least 1 quadrillion. |
| NFR-8 | Usability | A new user earns the first gold within 1 minute of opening the app. |
| NFR-9 | Accessibility | No information is shown by color alone. Animations can be reduced. |
| NFR-10 | Compatibility | The app runs on Windows 10 and Windows 11, with one or more screens. |
| NFR-11 | Security | The overlay and control panel have no direct access to system functions. They use a small, fixed set of messages, as the current code does. |
| NFR-12 | Maintainability | Gold values, multiplier rules, power-ups and prices are kept in one settings file. |

## Risks and limits

| Risk | Response |
| --- | --- |
| The game itself becomes a distraction. | Keep the overlay small, and allow buying only in the shop window. |
| Gold grows too fast or too slowly. | Keep all values in one settings file and tune them by play testing. |
| Pointer movement is only a guess at reading. | Little gold for reading. Checking for text comes later (FR-7). |
| Antivirus software may flag an app that watches the keyboard. | Never store keys, detect only while the app is open, and explain this on first start. |
| Site names in window titles are not always present. | Test each site on the starting list. Consider a browser extension later. |
| The app may not receive input from programs running as administrator, and exclusive full-screen games may hide the overlay. | State this limit in the app's help. |

## Open items

These decisions are still needed.

| Item | What to decide |
| --- | --- |
| Name | The final name of the app. |
| Power-ups | Confirm the list, effects and prices, including automatic gold. |
| Multiplier timing | When it starts to fall, how fast it falls, and when the combo resets. |
| Doomscrolling | Whether the multiplier should fall faster than when idle. |
| Long-term goals | Whether to add milestones, levels, or a restart that gives a permanent bonus. |
| Streak | Whether to keep it, and how much gold a day needs. |
| Sound | Whether there are sound effects or music, and how to mute them. |
| Proposed values | Confirm or change every value marked as proposed, after play testing. |
