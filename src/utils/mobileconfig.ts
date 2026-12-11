export interface EkrisviProfileOptions {
  appName?: string;
  targetUrl?: string;
  iosPortalUrl?: string;
}

const DEFAULT_TARGET_URL = 'https://ekrisvi.vercel.app/ios-appfile/jailbreak/html.json';
const LOGO_IMAGE_SRC = '/assets/aistudio/IMG_2021_c64c8c20.jpeg';
const PRESIGNED_PROFILE_PATH = '/Ekrisvi-signed.mobileconfig';
const API_PROFILE_PATH = '/api/ekrisvi.mobileconfig';

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().toUpperCase();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'
    .replace(/[xy]/g, (char) => {
      const rand = (Math.random() * 16) | 0;
      const val = char === 'x' ? rand : (rand & 0x3) | 0x8;
      return val.toString(16);
    })
    .toUpperCase();
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function renderEkrisviIconBase64(): Promise<string> {
  const size = 180;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    return '';
  }

  const gradient = ctx.createLinearGradient(0, 0, 0, size);
  gradient.addColorStop(0, '#EE2B22');
  gradient.addColorStop(1, '#D91911');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to load Ekrisvi logo image'));
      image.src = LOGO_IMAGE_SRC;
    });

    const cropX = img.naturalWidth * 0.1;
    const cropY = img.naturalHeight * 0.1;
    const cropW = img.naturalWidth * 0.8;
    const cropH = img.naturalHeight * 0.8;
    ctx.drawImage(img, cropX, cropY, cropW, cropH, 0, 0, size, size);
  } catch {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 116px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('∑', size / 2, size / 2 + 4);
  }

  const dataUrl = canvas.toDataURL('image/png');
  return dataUrl.replace(/^data:image\/png;base64,/, '');
}

export async function buildEkrisviMobileconfig(
  options: EkrisviProfileOptions = {},
): Promise<string> {
  const appName = options.appName ?? 'Ekrisvi';
  const targetUrl = options.targetUrl ?? DEFAULT_TARGET_URL;
  const rootUuid = generateUuid();
  const clipUuid = generateUuid();
  const iconBase64 = await renderEkrisviIconBase64();

  const iconBlock = iconBase64
    ? `        <key>Icon</key>\n        <data>\n        ${iconBase64}\n        </data>\n`
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
  <dict>
    <key>PayloadContent</key>
    <array>
      <dict>
        <key>FullScreen</key>
        <true/>
${iconBlock}        <key>IsRemovable</key>
        <true/>
        <key>Label</key>
        <string>${escapeXml(appName)}</string>
        <key>PayloadDescription</key>
        <string>Configures ${escapeXml(appName)} Web Clip</string>
        <key>PayloadDisplayName</key>
        <string>${escapeXml(appName)} Web Clip</string>
        <key>PayloadIdentifier</key>
        <string>app.ekrisvi.ios.webclip.${clipUuid}</string>
        <key>PayloadType</key>
        <string>com.apple.webClip.managed</string>
        <key>PayloadUUID</key>
        <string>${clipUuid}</string>
        <key>PayloadVersion</key>
        <integer>1</integer>
        <key>Precomposed</key>
        <true/>
        <key>URL</key>
        <string>${escapeXml(targetUrl)}</string>
      </dict>
    </array>
    <key>PayloadDescription</key>
    <string>Install ${escapeXml(appName)} directly from iOS Settings.</string>
    <key>PayloadDisplayName</key>
    <string>${escapeXml(appName)}</string>
    <key>PayloadIdentifier</key>
    <string>app.ekrisvi.ios.profile</string>
    <key>PayloadOrganization</key>
    <string>${escapeXml(appName)}</string>
    <key>PayloadRemovalDisallowed</key>
    <false/>
    <key>PayloadType</key>
    <string>Configuration</string>
    <key>PayloadUUID</key>
    <string>${rootUuid}</string>
    <key>PayloadVersion</key>
    <integer>1</integer>
  </dict>
</plist>
`;
}

function triggerDownloadFromBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}

export async function downloadEkrisviProfile(
  options: EkrisviProfileOptions = {},
): Promise<{signed: boolean; verified: boolean; xml: string}> {
  // 1. Prefer pre-signed binary in /public if provided
  try {
    const headRes = await fetch(PRESIGNED_PROFILE_PATH, {method: 'HEAD'});
    const contentType = headRes.headers.get('content-type') ?? '';
    if (headRes.ok && !contentType.includes('text/html')) {
      const link = document.createElement('a');
      link.href = PRESIGNED_PROFILE_PATH;
      link.download = 'Ekrisvi.mobileconfig';
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return {signed: true, verified: true, xml: ''};
    }
  } catch {
    // Continue to API signing route
  }

  // 2. Request server-signed PKCS#7 DER profile
  const iconBase64 = await renderEkrisviIconBase64();
  try {
    const apiRes = await fetch(API_PROFILE_PATH, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({iconBase64}),
    });
    const contentType = apiRes.headers.get('content-type') ?? '';
    if (apiRes.ok && contentType.includes('apple-aspen-config')) {
      const isSigned = apiRes.headers.get('x-profile-signed') === 'true';
      const isVerified = apiRes.headers.get('x-profile-verified') === 'true';
      const buffer = await apiRes.arrayBuffer();
      const blob = new Blob([buffer], {type: 'application/x-apple-aspen-config'});
      triggerDownloadFromBlob(blob, 'Ekrisvi.mobileconfig');
      return {signed: isSigned, verified: isVerified, xml: ''};
    }
  } catch {
    // Fallback to client-side XML generation
  }

  // 3. Static client fallback
  const xml = await buildEkrisviMobileconfig(options);
  const blob = new Blob([xml], {type: 'application/x-apple-aspen-config'});
  triggerDownloadFromBlob(blob, 'Ekrisvi.mobileconfig');

  return {signed: false, verified: false, xml};
}
