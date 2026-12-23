# Grantsco Aero v5

The full ZIP contains the complete site. With the update ZIP, merge its contents into your v4 site root beside index.html. The update includes all 30 fish. Keep your existing CNAME, images, 2000sAds, cursors, Conan and Overwatch files. Back up any personal edits, especially custom server entries in servers.js and publicLabFeed in lab.js. The original modpack is no longer linked. Remove the old ZIP from your hosting separately if you also want it unavailable by direct URL.

## Posting announcements

Edit announcements.js in the site root. Duplicate the first entry, including its trailing comma, at the top of the list. Change title and body, then update or omit the date. Save and publish that file. The two initial entries are editable examples. Only people with access to the site files can publish updates. An empty array shows a short empty state. Content is plain text.

## Adding icons

Add your own transparent PNG, WebP, ICO or SVG files to icons/. Set each filename in icons/icons.js, for example home: "home.png". The layout displays them at 24 by 24 pixels. Empty names leave text only. Use artwork you own or have permission to publish.

## Homepage

Server Hub groups the address, status and refresh control at the top. Enter additional public servers in servers.js. The status check runs on page load, server selection and manual refresh. To use your own banner, change image to a local path such as images/minecraft.jpg.

Home Lab shows one machine at a time. Use the menu to switch machines when multiple readings are available. The Random button selects a different vintage ad. Click the image to enlarge it.

## Owner-managed cursors

For GitHub Pages using the default Jekyll branch build, push image files directly into cursors/ and wait for the site to rebuild. Keep cursors/catalog.json in place. It is a Jekyll template that generates the list when published. If your deployment skips Jekyll, use the Windows method below.

For local previews or plain static hosting on Windows, add or remove files, then double-click cursors/refresh.cmd. This rebuilds cursors/local.js. Include that file with your images when publishing. You can also edit the filename array in local.js manually. No visitor upload form or server-side file writer is included.

- Use 32 × 32 PNG, CUR or self-contained SVG files with explicit dimensions. Use unique names starting with a letter or digit, with spaces, underscores or hyphens.
- Example: blue-shell@16-16.png places the click point at pixel (16,16). PNG and SVG default to (2,2). CUR uses the embedded point unless overridden.
- Open Customize → Mouse cursor to select an installed cursor. Refresh the page after adding or removing files.
- site.js uses the parent page stylesheet for cursor paths. These choices apply to the homepage. The separate game and stats pages retain their own controls.

## Bubble tuning

Search site.js for bubbleSettings. Times are in milliseconds. Change count for the population, staggerMs for initial spacing, cooldownMs for the minimum return delay and minFlightMs / extraFlightMs for speed. Each new flight starts below the bottom edge. The trail is decorative and never scores. Scores are local to the visitor's browser.

## Virtual Aquarium

Open Aquarium from the navigation bar. Your existing bubble count in this browser unlocks each reward automatically. Nothing is deducted. Select an unlocked item to hide or show it. Feed fish attracts visible fish for five seconds. Pause freezes swimming, and reduced-motion visitors start paused. Enable Floating bubbles under Customize to earn more points.

Edit the ordered items list at the top of reef.js to change thresholds and artwork (see aquarium/README.md). The first fish is free. The original bubble settings are in site.js. Keep the same domain and browser to retain progress. A local preview and the published site use separate browser storage.

## Home Lab on Windows

Static visitors see explicitly labeled sample data by default. For live readings on the computer being monitored, install Python 3.10 or newer, extract this folder and open PowerShell here. Run these two commands.

    py -m pip install psutil
    py lab.py

Keep the terminal open and visit http://127.0.0.1:8765/#lab on that same computer. Press Ctrl+C to stop. This private preview listens on loopback only. It does not publish your readings. To monitor another drive, change DISK in lab.py to a drive root such as "D:/". Change LABEL for a friendly name. CPU temperature appears only with a supported sensor and may be absent on Windows.

### Viewing a remote server without opening a port

Install psutil on that server and run the following command there.

    py lab.py --snapshot

On Linux use python3 in place of py. Copy the printed JSON file from the server to your desktop. On the website expand Home Lab → Connect your own machine, then choose that file. It is read locally and never uploaded. A snapshot is a single reading. Run the command again for new readings. The same file in your user folder is replaced each time.

### Optional shared live data

To share readings with all visitors, set publicLabFeed in lab.js to an HTTPS endpoint serving the format below. Configure your own publisher to refresh the JSON. Cross-origin endpoints must allow GET from your site origin. Avoid including private addresses, credentials or identifying details. Do not expose the local preview server. Leave the setting empty to keep demo mode on your published site.

    {"capturedAt":"2026-12-23T14:00:00Z","machines":[{"name":"Game server","cpu":27,"ram":63,"disk":41,"uptime":12345,"temp":52}]}

Use a current UTC timestamp, percentages from 0 through 100, uptime in seconds and optional CPU temperature in Celsius. Up to 20 machine entries can share a timestamp. The visible dashboard checks every 30 seconds. Readings older than two minutes are labeled stale. Failed requests clear the readings. Imported snapshots suspend automatic refresh until you use Refresh or reload the page.

