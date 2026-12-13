import {execFileSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';
import express, {type Request, type Response} from 'express';
import forge from 'node-forge';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const APP_NAME = 'Ekrisvi';
const PROFILE_WEBCLIP_URL = 'https://ekrisvi.vercel.app/?app=1';
const TARGET_WEBCLIP_URL = 'https://ekrisvi.vercel.app/?app=1';
const LOGO_ASSET_PATH = path.resolve(__dirname, 'public/assets/aistudio/IMG_2021_c64c8c20.jpeg');
const PRESIGNED_PROFILE_PATH = path.resolve(__dirname, 'public/Ekrisvi-signed.mobileconfig');
const BASE64_PATTERN = /^[A-Za-z0-9+/=\r\n]{1,250000}$/;

interface SigningMaterial {
  certPem: string;
  keyPem: string;
  chainPem: string;
  verified: boolean;
}

let cachedSelfSignedPair: {certPem: string; keyPem: string} | null = null;
let cachedForgeIdentity: {
  cert: forge.pki.Certificate;
  privateKey: forge.pki.rsa.PrivateKey;
} | null = null;

function getForgeSigningIdentity() {
  if (cachedForgeIdentity) {
    return cachedForgeIdentity;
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
  cachedForgeIdentity = {cert, privateKey: keys.privateKey};
  return cachedForgeIdentity;
}

function signMobileconfigWithForge(xml: string): Buffer {
  const {cert, privateKey} = getForgeSigningIdentity();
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

function normalizePem(raw: string | undefined): string {
  if (!raw) return '';
  return raw.replace(/\\n/g, '\n').trim();
}

function hasEnvSigningCert(): boolean {
  return Boolean(
    normalizePem(process.env.MOBILECONFIG_CERT_PEM) &&
      normalizePem(process.env.MOBILECONFIG_KEY_PEM),
  );
}

function hasPresignedProfile(): boolean {
  return fs.existsSync(PRESIGNED_PROFILE_PATH);
}

function getOrCreateSelfSignedPair(): {certPem: string; keyPem: string} {
  if (cachedSelfSignedPair) {
    return cachedSelfSignedPair;
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ekrisvi-cert-'));
  fs.chmodSync(tempDir, 0o700);

  try {
    const keyPath = path.join(tempDir, 'key.pem');
    const certPath = path.join(tempDir, 'cert.pem');

    execFileSync(
      'openssl',
      [
        'req',
        '-x509',
        '-newkey',
        'rsa:2048',
        '-keyout',
        keyPath,
        '-out',
        certPath,
        '-days',
        '365',
        '-nodes',
        '-subj',
        '/CN=Ekrisvi/O=Ekrisvi',
      ],
      {shell: false, timeout: 10_000, stdio: 'pipe'},
    );

    cachedSelfSignedPair = {
      certPem: fs.readFileSync(certPath, 'utf8'),
      keyPem: fs.readFileSync(keyPath, 'utf8'),
    };
    return cachedSelfSignedPair;
  } finally {
    fs.rmSync(tempDir, {recursive: true, force: true});
  }
}

function resolveSigningMaterial(): SigningMaterial {
  const envCert = normalizePem(process.env.MOBILECONFIG_CERT_PEM);
  const envKey = normalizePem(process.env.MOBILECONFIG_KEY_PEM);
  const envChain = normalizePem(process.env.MOBILECONFIG_CHAIN_PEM);

  if (envCert && envKey) {
    return {
      certPem: envCert,
      keyPem: envKey,
      chainPem: envChain,
      verified: true,
    };
  }

  const selfSigned = getOrCreateSelfSignedPair();
  return {
    certPem: selfSigned.certPem,
    keyPem: selfSigned.keyPem,
    chainPem: '',
    verified: false,
  };
}

function readDefaultLogoBase64(): string {
  try {
    if (fs.existsSync(LOGO_ASSET_PATH)) {
      return fs.readFileSync(LOGO_ASSET_PATH).toString('base64');
    }
  } catch {
    // Ignore read error and omit icon block if unavailable
  }
  return '';
}

function buildMobileconfigXml(iconBase64: string, webClipUrl: string): string {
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
        <string>${webClipUrl}</string>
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

function signMobileconfigWithOpenSsl(
  xmlContent: string,
  material: SigningMaterial,
): Buffer {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ekrisvi-sign-'));
  fs.chmodSync(tempDir, 0o700);

  try {
    const inPath = path.join(tempDir, 'unsigned.mobileconfig');
    const outPath = path.join(tempDir, 'signed.mobileconfig');
    const certPath = path.join(tempDir, 'cert.pem');
    const keyPath = path.join(tempDir, 'key.pem');
    const chainPath = path.join(tempDir, 'chain.pem');

    fs.writeFileSync(inPath, xmlContent, {encoding: 'utf8', mode: 0o600});
    fs.writeFileSync(certPath, material.certPem, {encoding: 'utf8', mode: 0o600});
    fs.writeFileSync(keyPath, material.keyPem, {encoding: 'utf8', mode: 0o600});

    const args = [
      'smime',
      '-sign',
      '-signer',
      certPath,
      '-inkey',
      keyPath,
      '-in',
      inPath,
      '-out',
      outPath,
      '-outform',
      'der',
      '-nodetach',
    ];

    if (material.chainPem) {
      fs.writeFileSync(chainPath, material.chainPem, {encoding: 'utf8', mode: 0o600});
      args.push('-certfile', chainPath);
    }

    execFileSync('openssl', args, {shell: false, timeout: 10_000, stdio: 'pipe'});
    return fs.readFileSync(outPath);
  } finally {
    fs.rmSync(tempDir, {recursive: true, force: true});
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '350kb'}));

  app.get('/api/profile', (_req: Request, res: Response) => {
    try {
      const iconBase64 = readDefaultLogoBase64();
      const xml = buildMobileconfigXml(iconBase64, PROFILE_WEBCLIP_URL);
      const signedDer = signMobileconfigWithForge(xml);
      res.setHeader('Content-Type', 'application/x-apple-aspen-config');
      res.setHeader('Content-Disposition', 'attachment; filename=ekrisvi.mobileconfig');
      res.setHeader('Cache-Control', 'no-store');
      res.send(signedDer);
    } catch {
      res.status(500).json({error: 'Failed to generate signed mobileconfig profile.'});
    }
  });

  app.get('/api/profile-status', (_req: Request, res: Response) => {
    if (hasPresignedProfile()) {
      res.json({signed: true, verified: true, source: 'presigned'});
      return;
    }
    if (hasEnvSigningCert()) {
      res.json({signed: true, verified: true, source: 'env-cert'});
      return;
    }
    res.json({signed: true, verified: false, source: 'self-signed'});
  });

  const handleMobileconfigRequest = (req: Request, res: Response) => {
    if (hasPresignedProfile()) {
      const signedBuffer = fs.readFileSync(PRESIGNED_PROFILE_PATH);
      res.setHeader('Content-Type', 'application/x-apple-aspen-config');
      res.setHeader('Content-Disposition', 'attachment; filename="Ekrisvi.mobileconfig"');
      res.setHeader('X-Profile-Signed', 'true');
      res.setHeader('X-Profile-Verified', 'true');
      res.send(signedBuffer);
      return;
    }

    let iconBase64 = '';
    if (req.method === 'POST' && req.body && typeof req.body.iconBase64 === 'string') {
      const candidate = req.body.iconBase64.replace(/\s+/g, '');
      if (!BASE64_PATTERN.test(candidate)) {
        res.status(400).json({error: 'Invalid icon payload format.'});
        return;
      }
      iconBase64 = candidate;
    } else {
      iconBase64 = readDefaultLogoBase64();
    }

    const xml = buildMobileconfigXml(iconBase64, TARGET_WEBCLIP_URL);

    try {
      const material = resolveSigningMaterial();
      const signedDer = signMobileconfigWithOpenSsl(xml, material);
      res.setHeader('Content-Type', 'application/x-apple-aspen-config');
      res.setHeader('Content-Disposition', 'attachment; filename="Ekrisvi.mobileconfig"');
      res.setHeader('X-Profile-Signed', 'true');
      res.setHeader('X-Profile-Verified', material.verified ? 'true' : 'false');
      res.send(signedDer);
    } catch {
      res.status(500).json({error: 'Unable to sign configuration profile.'});
    }
  };

  app.get('/api/ekrisvi.mobileconfig', handleMobileconfigRequest);
  app.post('/api/ekrisvi.mobileconfig', handleMobileconfigRequest);

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^\/(?!api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ekrisvi server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
