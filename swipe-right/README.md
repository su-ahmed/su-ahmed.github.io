# Swipe Right

Clean up your iPhone photo library: swipe right to keep, left to mark for deletion.
Nothing is deleted until you open **Review**, tap **Delete all**, and confirm in the iOS pop-up.

## First-time setup (Windows)

1. On your iPhone, install **Expo Go** from the App Store.
2. On your laptop, install **Node.js** from <https://nodejs.org>. Pick the version marked **LTS** and accept all the defaults.
3. Put this `swipe-right` folder somewhere short, such as `C:\swipe-right`.
4. Press the Windows key, type `cmd`, and open **Command Prompt**. (Not PowerShell, which may block `npm`.)
5. Run these one at a time. The second takes a few minutes.

   ```bat
   cd C:\swipe-right
   ```
   ```bat
   npm install
   ```

## Every time you want to use it

1. Connect the iPhone and laptop to the **same Wi-Fi**.
2. In Command Prompt:

   ```bat
   cd C:\swipe-right
   ```
   ```bat
   npm start
   ```
3. If Windows Firewall asks about Node.js, tick **Private networks** and click **Allow access**.
4. When the QR code appears, scan it with the iPhone **Camera** app and tap the banner. Expo Go opens the app. The first load is slow.
5. If the iPhone asks to find devices on your local network, tap **Allow**.
6. When asked for photos, choose **Allow Full Access**.

Leave Command Prompt open while you use the app. Press `Ctrl + C` in it to stop.

## If the phone can't connect

Try these in order:

1. **Same network?** Guest Wi-Fi often blocks devices from seeing each other. Turn off any VPN on both.
2. **Local network permission:** iPhone Settings → Privacy & Security → Local Network → turn on **Expo Go**.
3. **Network type:** Windows Settings → Network & Internet → Wi-Fi → your network → choose **Private**.
4. **Firewall:** press the Windows key, type `Allow an app through Windows Firewall`, open it, click **Change settings**, find **Node.js** and tick **Private**. If it isn't listed, click **Allow another app** and browse to `C:\Program Files\nodejs\node.exe`.
5. **Tunnel mode**, which goes over the internet and avoids Wi-Fi and firewall problems. It is slower. Install it once:

   ```bat
   npm install -g @expo/ngrok
   ```
   Then use this instead of `npm start`:
   ```bat
   npm run tunnel
   ```
   If that fails to connect, use Expo's own tunnel instead. It needs a free account from <https://expo.dev>:

   ```bat
   npx expo login
   ```
   ```bat
   npx expo start --tunnel
   ```
   Only the app's code goes through a tunnel, never your photos.

## Good to know

- The Liquid Glass look needs **iOS 26 or newer**. Older iPhones get the same layout with solid buttons.
- Deleted photos stay in **Recently Deleted** for up to 30 days. Storage is freed only when you empty it in the Photos app.
- With iCloud Photos on, deleting a photo removes it from all your Apple devices.
- Your progress is saved on the iPhone, inside Expo Go. Deleting Expo Go, or starting the app from a different computer, starts you from zero. Your photos are not affected.
- If Expo Go says the project's SDK version is not supported, Expo Go has moved on and this project needs upgrading to match.
- If swiping feels jerky, start with `npm start -- --no-dev`, which runs the faster version.
