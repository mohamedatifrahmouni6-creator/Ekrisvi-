import crypto from 'node:crypto';
import fs from 'node:fs';
import type {IncomingMessage, ServerResponse} from 'node:http';
import path from 'node:path';
import forge from 'node-forge';

const APP_NAME = 'Ekrisvi';
const WEBCLIP_URL = 'https://ekrisvi.vercel.app/?app=1';

let cachedSigningIdentity: {
  cert: forge.pki.Certificate;
  privateKey: forge.pki.rsa.PrivateKey;
} | null = null;

function getEkrisviSigningIdentity() {
  if (cachedSigningIdentity) {
    return cachedSigningIdentity;
  }

  const keys = forge.pki.rsa.generateKeyPair({bits: 2048});
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = '01';

  const now = new Date();
  cert.validity.notBefore = new Date(now.getTime() - 60_000);
  cert.validity.notAfter = new Date(now.getTime());
  cert.validity.notAfter.setFullYear(now.getFullYear() + 1);

  const attrs = [
    {name: 'commonName', value: 'Ekrisvi'},
    {name: 'organizationName', value: 'Ekrisvi'},
  ];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.setExtensions([
    {name: 'basicConstraints', cA: true},
    {
      name: 'keyUsage',
      keyCertSign: true,
      digitalSignature: true,
      nonRepudiation: true,
    },
  ]);

  cert.sign(keys.privateKey, forge.md.sha256.create());
  cachedSigningIdentity = {cert, privateKey: keys.privateKey};
  return cachedSigningIdentity;
}

function readRedSigmaIconBase64(): string {
  const candidates = [
    path.resolve(process.cwd(), 'public/assets/aistudio/IMG_2021_c64c8c20.jpeg'),
    path.resolve(process.cwd(), 'dist/assets/aistudio/IMG_2021_c64c8c20.jpeg'),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        return fs.readFileSync(candidate).toString('base64');
      }
    } catch {
      // Check next candidate path
    }
  }
  return '';
}

function buildEkrisviMobileconfigXml(iconBase64: string): string {
  const rootUuid = crypto.randomUUID().toUpperCase();
  const clipUuid = crypto.randomUUID().toUpperCase();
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
        <string>${APP_NAME}</string>
        <key>PayloadDescription</key>
        <string>Configures ${APP_NAME} Web Clip</string>
        <key>PayloadDisplayName</key>
        <string>${APP_NAME} Web Clip</string>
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
        <string>${WEBCLIP_URL}</string>
      </dict>
    </array>
    <key>PayloadDescription</key>
    <string>Install ${APP_NAME} directly from iOS Settings.</string>
    <key>PayloadDisplayName</key>
    <string>${APP_NAME}</string>
    <key>PayloadIdentifier</key>
    <string>app.ekrisvi.ios.profile</string>
    <key>PayloadOrganization</key>
    <string>${APP_NAME}</string>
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

function signMobileconfigWithForge(xml: string): Buffer {
  const {cert, privateKey} = getEkrisviSigningIdentity();
  const p7 = forge.pkcs7.createSignedData();
  p7.content = forge.util.createBuffer(xml, 'utf8');
  p7.addCertificate(cert);
  p7.addSigner({
    key: privateKey,
    certificate: cert,
    digestAlgorithm: forge.pki.oids.sha256,
    authenticatedAttributes: [
      {type: forge.pki.oids.contentType, value: forge.pki.oids.data},
      {type: forge.pki.oids.messageDigest},
      {type: forge.pki.oids.signingTime, value: new Date().toISOString()},
    ],
  });
  p7.sign();

  const derBytes = forge.asn1.toDer(p7.toAsn1()).getBytes();
  return Buffer.from(derBytes, 'binary');
}

export default async function handler(_req: IncomingMessage, res: ServerResponse) {
  try {
    const iconBase64 = readRedSigmaIconBase64();
    const xml = buildEkrisviMobileconfigXml(iconBase64);
    const signedDer = signMobileconfigWithForge(xml);

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/x-apple-aspen-config');
    res.setHeader('Content-Disposition', 'attachment; filename=ekrisvi.mobileconfig');
    res.setHeader('Cache-Control', 'no-store');
    res.end(signedDer);
  } catch {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({error: 'Failed to generate signed mobileconfig profile.'}));
  }
}
