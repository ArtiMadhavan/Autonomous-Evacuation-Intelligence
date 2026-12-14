# Run the redesigned mobile app

Extract the complete ZIP into a new folder. On Windows, open AEI and double-click **RUN-MOBILE.cmd**. It installs dependencies if required, detects the laptop Wi-Fi address, chooses a free development port and launches Expo with that address in the QR code. It makes no persistent network/firewall changes. Node.js 24 LTS and an Expo Go app compatible with this project's SDK 58 are required.

Manual alternative, from AEI/mobile:

```powershell
npm ci
node scripts/start-phone.cjs
```

On iPhone, install or update Expo Go from the [official Expo Go page](https://expo.dev/go), then scan the QR code in the terminal with Expo Go. Keep the iPhone and laptop on the same Wi-Fi and leave the terminal open. If Windows asks, allow Node.js on your trusted Private network. If the QR code cannot connect, check that the iPhone is not on a guest Wi-Fi or VPN. The launcher detects the Expo SDK declared by `mobile/package.json`; the installed Expo Go runtime must support SDK 58. Native store/development builds need their map provider's Android/iOS credentials and configuration.

## Use and demonstrate

- From Home, choose a training disaster and select current GPS, a map point, or the sample demo.
- Tap Find safe shelter → choose a card → View this route → Start navigation.
- Select walking or driving for shelter routes; ambulance mode routes to nearby hospitals in the synthetic training area. All modes use the same synthetic road graph, and travel times are illustrative.
- During navigation, **Path blocked? Reroute** simulates a road closure ahead and recalculates around blocked roads, choosing another reachable destination if needed.
- During navigation, use **Demo: move forward one road** to advance the simulated position and reach the arrival confirmation.
- Shelter arrival starts at zero and is saved locally per training scenario and shelter. Reaching a shelter records one arrival for that trip and shows recorded occupancy, capacity and remaining spaces; duplicate saves do not count twice. Hospital arrivals do not change shelter occupancy.
- Tap a map marker for shelter details.
- Start navigation, then Menu → Training studio → Block the road ahead to demonstrate re-routing. Make this shelter unreachable demonstrates automatic alternative-shelter navigation.
- SOS opens location and stored demo medical information. Sharing uses the native share sheet and does not dispatch emergency services.
- Menu → Offline readiness shows connection, package timestamp/save status and schematic mode. Save the package before disconnecting. Foreground GPS and routing use local data. Full offline street basemap downloads and background navigation are not implemented.

For an offline cold start without Metro, install a standalone native build. Expo Go is the development workflow. No Python server is required for the local mobile demonstration. The optional browser QA adapter can be started with `npm run web`; the mobile implementation remains native react-native-maps and SQLite.

## Optional training updates between devices

From AEI on a trusted classroom network:

```powershell
$env:AEI_BIND_HOST = '0.0.0.0'
python demo/server.py
```

Set `EXPO_PUBLIC_DEMO_SERVER_URL=http://YOUR_COMPUTER_LAN_IP:8080` in mobile/.env, then restart Expo. Use HTTPS for deployment; native transport rules can reject plain HTTP. Sign into the training server from Training studio with the temporary terminal password, then publish. Incoming packages are accepted only near the loaded scenario origin (100 m). Local training edits do not grant government access or publish official alerts.

See UX-REDESIGN.md for screen design and the remaining government-deployment work, and VALIDATION-MOBILE.md for verification. This is a training prototype with synthetic infrastructure, not an operational evacuation tool.
