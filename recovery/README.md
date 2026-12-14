# Tsukuyomi Recovery

An installable Android-friendly web app and its public product page. This folder is a standalone static site. It does not use the older Tsukuyomi server or API.

Run `python -m http.server 8100 --bind 127.0.0.1` from this directory and open `http://127.0.0.1:8100`. Deploy this directory as a static project on Vercel with no build step or custom backend. HTTPS is required for installation, location and native sharing outside localhost.

- Device nickname, trusted contact and recovery checklist are stored in the current browser only.
- The Android camera/file picker opens only when the user chooses to take or select a photo. Pictures are previewed locally and aren't uploaded. They may retain metadata; remove the photo before sharing if the image could include sensitive details.
- The current-location button requests permission and makes a one-time map link. Continuous sharing is started and stopped by the user in Google Maps, not in this app.
- The app passes content to the native share sheet only when asked. Browsers without file sharing offer an explicit photo download. Text can be copied or downloaded separately.
- Google Find Hub provides account-based lost-device controls through Google's own site.
