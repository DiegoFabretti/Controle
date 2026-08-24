import { SoftwareType } from '../types';

export interface NormalizedResult {
  rawName: string;
  rawVendor?: string;
  rawVersion?: string;
  rawComputer?: string;
  normalizedName: string;
  vendor: string;
  version: string;
  edition?: string;
  architecture?: string;
  softwareType: SoftwareType;
}

/**
 * Common vendor prefix/pattern detectors
 */
const KNOWN_VENDORS = [
  { prefix: /^(microsoft|msft)\s+/i, vendor: 'Microsoft' },
  { prefix: /^(autodesk)\s+/i, vendor: 'Autodesk' },
  { prefix: /^(adobe\s+systems|adobe)\s+/i, vendor: 'Adobe Inc.' },
  { prefix: /^(google\s+llc|google)\s+/i, vendor: 'Google LLC' },
  { prefix: /^(mozilla\s+corporation|mozilla)\s+/i, vendor: 'Mozilla Foundation' },
  { prefix: /^(oracle\s+corporation|oracle)\s+/i, vendor: 'Oracle Corporation' },
  { prefix: /^(dassault\s+syst[eè]mes|dassault)\s+/i, vendor: 'Dassault Systèmes' },
  { prefix: /^(corel\s+corporation|corel|alludo)\s+/i, vendor: 'Alludo (Corel)' },
  { prefix: /^(trimble\s+navigation|trimble)\s+/i, vendor: 'Trimble Inc.' },
  { prefix: /^(jetbrains\s+s\.r\.o\.|jetbrains)\s+/i, vendor: 'JetBrains' },
  { prefix: /^(mathworks)\s+/i, vendor: 'MathWorks' },
  { prefix: /^(videolan)\s+/i, vendor: 'VideoLAN' },
  { prefix: /^(igor\s+pavlov)\s+/i, vendor: 'Igor Pavlov' },
  { prefix: /^(win\.rar\s+gmbh|rarlab)\s+/i, vendor: 'win.rar GmbH' },
  { prefix: /^(acro\s+software|acro\s+software\s+inc\.?)\s+/i, vendor: 'Acro Software Inc.' },
  { prefix: /^(teamviewer\s+germany\s+gmbh|teamviewer)\s+/i, vendor: 'TeamViewer Germany GmbH' },
  { prefix: /^(anydesk\s+software\s+gmbh|anydesk)\s+/i, vendor: 'AnyDesk Software GmbH' },
  { prefix: /^(docker\s+inc\.|docker)\s+/i, vendor: 'Docker, Inc.' },
  { prefix: /^(piriform|gen\s+digital)\s+/i, vendor: 'Gen Digital (Piriform)' },
  { prefix: /^(broadcom|vmware)\s+/i, vendor: 'Broadcom Inc. (VMware)' },
  { prefix: /^(zoom\s+video\s+communications|zoom)\s+/i, vendor: 'Zoom Video Communications' },
  { prefix: /^(intel\s+corporation|intel)\s+/i, vendor: 'Intel Corporation' },
  { prefix: /^(realtek\s+semiconductor|realtek)\s+/i, vendor: 'Realtek Semiconductor' },
  { prefix: /^(nvidia\s+corporation|nvidia)\s+/i, vendor: 'NVIDIA Corporation' },
  { prefix: /^(advanced\s+micro\s+devices|amd)\s+/i, vendor: 'Advanced Micro Devices (AMD)' },
  { prefix: /^(dell\s+inc\.|dell)\s+/i, vendor: 'Dell Inc.' },
  { prefix: /^(hp\s+inc\.|hewlett-packard|hp)\s+/i, vendor: 'HP Inc.' },
  { prefix: /^(lenovo)\s+/i, vendor: 'Lenovo' },
  { prefix: /^(synaptics)\s+/i, vendor: 'Synaptics' },
  { prefix: /^(cisco\s+systems|cisco)\s+/i, vendor: 'Cisco Systems' },
];

/**
 * Detects software type (Driver, Component/Runtime, Browser, Dev tool, CAD, Utility, Updater, Plugin, Service, etc.)
 */
export function detectSoftwareType(
  normalizedName: string,
  rawName: string,
  vendor: string,
  category?: string
): SoftwareType {
  const combined = `${normalizedName} ${rawName} ${vendor} ${category || ''}`.toLowerCase();

  // 1. Updaters, Patches & Hotfixes
  if (
    /\b(update|hotfix|cumulative\s+update|security\s+update|service\s+pack|patch|atualiza[çc][aã]o|\.update\b|\bupdater\b|autodesk\s+access|adobe\s+creative\s+cloud\s+desktop|google\s+update)\b/i.test(
      combined
    )
  ) {
    return 'Atualizador';
  }

  // 2. Background Services, License & Identity Managers
  if (
    /\b(identity\s+manager|license\s+service|genuine\s+service|licensing\s+service|desktop\s+app\s+analytics|management\s+service|system\s+service|windows\s+service|background\s+agent)\b/i.test(
      combined
    )
  ) {
    return 'Serviço';
  }

  // 3. Plugins, Add-ins & Extensions
  if (
    /\b(add-in|addin|add-ins\s+manager|plugin|plug-in|extension\s+pack|revit\s+add-in|autocad\s+plugin)\b/i.test(
      combined
    )
  ) {
    return 'Plugin';
  }

  // 4. Libraries & Content Packs
  if (
    /\b(material\s+library|content\s+libraries|content\s+pack|revit\s+content|asset\s+library|sample\s+files|templates\s+pack)\b/i.test(
      combined
    )
  ) {
    return 'Biblioteca';
  }

  // 5. Hardware Drivers
  if (
    /\b(driver|audio\s+driver|graphics\s+driver|display\s+driver|wireless\s+driver|ethernet\s+driver|lan\s+driver|chipset|touchpad|synaptics|bluetooth\s+driver|realtek\s+audio|intel\s+graphics|nvidia\s+geforce|nvidia\s+graphics|amd\s+radeon|card\s+reader|management\s+engine\s+components|me\s+components|rapid\s+storage)\b/i.test(
      combined
    )
  ) {
    return 'Driver';
  }

  // 6. Components, Runtimes & System SDKs
  if (
    /\b(visual\s+c\+\+|redistributable|\.net\s+framework|\.net\s+core|\.net\s+runtime|directx|openal|java\s+runtime|jre|windows\s+app\s+sdk|msxml|vcredist|runtime\s+environment|ole\s+db|sql\s+server\s+native\s+client|webview2\s+runtime)\b/i.test(
      combined
    )
  ) {
    return 'Runtime';
  }

  // 7. Web Browsers
  if (/\b(chrome|firefox|edge|opera|brave|safari|chromium|vivaldi)\b/i.test(combined)) {
    return 'Navegador Web';
  }

  // 8. Communication & Collaboration
  if (/\b(teams|zoom|slack|discord|skype|webex|telegram|whatsapp|mattermost)\b/i.test(combined)) {
    return 'Comunicação e Colaboração';
  }

  // 9. Development Tools
  if (
    /\b(visual\s+studio\s+code|vs\s+code|intellij|pycharm|eclipse|git|node\.js|python|docker|postman|dbeaver|insomnia|sublime\s+text|android\s+studio|wireshark|putty|heidisql|jdk|development\s+kit)\b/i.test(
      combined
    )
  ) {
    return 'Ferramenta de Desenvolvimento';
  }

  // 10. Design & Multimedia & CAD
  if (
    /\b(autocad|revit|inventor|solidworks|civil\s+3d|photoshop|illustrator|coreldraw|indesign|premiere|sketchup|after\s+effects|3ds\s+max|maya|archicad|lumion|matlab)\b/i.test(
      combined
    )
  ) {
    return 'Aplicativo';
  }

  if (/\b(vlc|gimp|inkscape|obs\s+studio|audacity|blender|handbrake|k-lite)\b/i.test(combined)) {
    return 'Design e Multimídia';
  }

  // 11. Office Productivity
  if (/\b(libreoffice|openoffice|acrobat\s+reader|cutepdf|pdfsam|foxit|microsoft\s+365|office|word|excel|powerpoint)\b/i.test(combined)) {
    return 'Produtividade de Escritório';
  }

  // 12. Security & Antivirus
  if (/\b(antivirus|defender|kaspersky|symantec|mcafee|bitdefender|crowdstrike|sentinelone|trend\s+micro|sophos)\b/i.test(combined)) {
    return 'Segurança e Antivírus';
  }

  // 13. Utilities / Compression / Remote access
  if (/\b(7-zip|winrar|teamviewer|anydesk|ccleaner|anyviewer|treeview|bleachbit|rufus|winscp|filezilla)\b/i.test(combined)) {
    return 'Utilitário / Freeware';
  }

  return 'Aplicativo';
}

/**
 * Normalizes an OCS Inventory software name string to product identity
 */
export function normalizeSoftwareName(
  input: string,
  rawVendor?: string,
  rawVersion?: string,
  rawComputer?: string
): NormalizedResult {
  let cleaned = (input || '').trim();
  let detectedArchitecture = '';
  let detectedVersion = rawVersion?.trim() || '';
  let detectedVendor = rawVendor?.trim() || '';
  let detectedEdition = '';

  // Extract GUIDs / MSI Product codes like {90160000-008C-0000-0000-0000000FF1CE}
  cleaned = cleaned.replace(/\{[0-9a-fA-F-]{36}\}/g, '').trim();

  // Extract Architecture
  if (/\b(x64|64-bit|win64|amd64|_64)\b/i.test(cleaned)) {
    detectedArchitecture = '64-bit (x64)';
    cleaned = cleaned.replace(/\b\(?(x64|64-bit|win64|amd64|_64)\)?\b/gi, '').trim();
  } else if (/\b(x86|32-bit|win32|i386|_32)\b/i.test(cleaned)) {
    detectedArchitecture = '32-bit (x86)';
    cleaned = cleaned.replace(/\b\(?(x86|32-bit|win32|i386|_32)\)?\b/gi, '').trim();
  }

  // Remove common noisy language suffixes: " - English", "(En-US)", "pt-BR", "Language Pack"
  cleaned = cleaned.replace(/\s*-\s*(english|portuguese|brazilian|en-us|pt-br|es-es|german|french)\b/gi, '');
  cleaned = cleaned.replace(/\s*\((english|portuguese|en-us|pt-br|mui|language pack|en|pt)\)\s*/gi, '');
  cleaned = cleaned.replace(/\s+language pack\b/gi, '');

  // Detect Vendor if not provided
  if (!detectedVendor || detectedVendor.toLowerCase() === 'desconhecido' || detectedVendor.toLowerCase() === 'n/a') {
    for (const v of KNOWN_VENDORS) {
      if (v.prefix.test(cleaned)) {
        detectedVendor = v.vendor;
        break;
      }
    }
    // Specific heuristics
    if (/cutepdf/i.test(cleaned)) detectedVendor = 'Acro Software Inc.';
    else if (/autocad|revit|inventor|3ds\s+max|maya/i.test(cleaned)) detectedVendor = 'Autodesk';
    else if (/acrobat|photoshop|illustrator|indesign|premiere/i.test(cleaned)) detectedVendor = 'Adobe Inc.';
    else if (/chrome/i.test(cleaned)) detectedVendor = 'Google LLC';
    else if (/7-zip/i.test(cleaned)) detectedVendor = 'Igor Pavlov';
    else if (/vlc/i.test(cleaned)) detectedVendor = 'VideoLAN';
    else if (/winrar/i.test(cleaned)) detectedVendor = 'win.rar GmbH';
    else if (/teamviewer/i.test(cleaned)) detectedVendor = 'TeamViewer Germany GmbH';
    else if (/anydesk/i.test(cleaned)) detectedVendor = 'AnyDesk Software GmbH';
    else if (/solidworks/i.test(cleaned)) detectedVendor = 'Dassault Systèmes';
    else if (/coreldraw/i.test(cleaned)) detectedVendor = 'Alludo (Corel)';
    else if (/sketchup/i.test(cleaned)) detectedVendor = 'Trimble Inc.';
    else if (/realtek/i.test(cleaned)) detectedVendor = 'Realtek Semiconductor';
    else if (/intel/i.test(cleaned)) detectedVendor = 'Intel Corporation';
    else if (/nvidia/i.test(cleaned)) detectedVendor = 'NVIDIA Corporation';
  }

  // Detect Edition (Pro, Professional, Enterprise, Community, Ultimate, Standard, Free, Express, LT, Reader)
  if (/\b(reader)\b/i.test(cleaned)) detectedEdition = 'Reader';
  else if (/\b(pro|professional)\b/i.test(cleaned)) detectedEdition = 'Professional';
  else if (/\b(enterprise)\b/i.test(cleaned)) detectedEdition = 'Enterprise';
  else if (/\b(community)\b/i.test(cleaned)) detectedEdition = 'Community';
  else if (/\b(ultimate)\b/i.test(cleaned)) detectedEdition = 'Ultimate';
  else if (/\b(standard)\b/i.test(cleaned)) detectedEdition = 'Standard';
  else if (/\b(business)\b/i.test(cleaned)) detectedEdition = 'Business';
  else if (/\b(lt)\b/i.test(cleaned)) detectedEdition = 'LT';
  else if (/\b(free|freeware)\b/i.test(cleaned)) detectedEdition = 'Free';

  // Extract trailing or embedded version year or numbers if rawVersion was not passed
  if (!detectedVersion || detectedVersion === 'Não informada') {
    const yearMatch = cleaned.match(/\b(20\d\d)\b/);
    if (yearMatch) {
      detectedVersion = yearMatch[1];
    } else {
      const semverMatch = cleaned.match(/\bv?(\d+(\.\d+)+)\b/);
      if (semverMatch) {
        detectedVersion = semverMatch[1];
      }
    }
  }

  // Clean version numbers from product normalized name (so CutePDF Writer 3.2 -> CutePDF Writer)
  let normalized = cleaned;

  // Remove release / version prefix phrases like "release 0.80", "v6.24", "v3.1", "version 15.50"
  normalized = normalized.replace(/\b(release|version|ver\.?|v)\s*\d+(\.\d+)*/gi, '').trim();

  // Remove standalone trailing year like "AutoCAD 2025" -> "AutoCAD"
  normalized = normalized.replace(/\s+\b20\d\d\b/g, '').trim();

  // Remove standalone version numbers like "3.2", "149.0", "23.01", "7.6.4"
  normalized = normalized.replace(/\s+\bv?\d+(\.\d+)+\b/g, '').trim();

  // Remove empty parentheses left behind like "()", "( )"
  normalized = normalized.replace(/\(\s*\)/g, '').trim();

  // Strip excessive spaces and trailing dashes
  normalized = normalized
    .replace(/\s{2,}/g, ' ')
    .replace(/\s*-\s*$/, '')
    .trim();

  // Standardize common product naming
  if (/^cutepdf(\s+writer)?$/i.test(normalized)) {
    normalized = 'CutePDF Writer';
    detectedVendor = 'Acro Software Inc.';
  } else if (/^google\s+chrome$/i.test(normalized) || /^chrome$/i.test(normalized)) {
    normalized = 'Google Chrome';
    detectedVendor = 'Google LLC';
  } else if (/^vlc(\s+media\s+player)?$/i.test(normalized)) {
    normalized = 'VLC Media Player';
    detectedVendor = 'VideoLAN';
  } else if (/^7-?zip$/i.test(normalized)) {
    normalized = '7-Zip';
    detectedVendor = 'Igor Pavlov';
  } else if (/^notepad\+\+$/i.test(normalized)) {
    normalized = 'Notepad++';
    detectedVendor = 'Don Ho';
  } else if (/^autocad$/i.test(normalized)) {
    normalized = 'AutoCAD';
    detectedVendor = 'Autodesk';
  } else if (/^autocad\s+lt$/i.test(normalized)) {
    normalized = 'AutoCAD LT';
    detectedVendor = 'Autodesk';
  } else if (/^adobe\s+acrobat\s+pro$/i.test(normalized) || /^acrobat\s+pro$/i.test(normalized)) {
    normalized = 'Adobe Acrobat Pro';
    detectedVendor = 'Adobe Inc.';
  } else if (/^adobe\s+acrobat\s+reader(\s+dc)?$/i.test(normalized) || /^acrobat\s+reader$/i.test(normalized)) {
    normalized = 'Adobe Acrobat Reader';
    detectedVendor = 'Adobe Inc.';
  } else if (/^winrar$/i.test(normalized)) {
    normalized = 'WinRAR';
    detectedVendor = 'win.rar GmbH';
  }

  const softwareType = detectSoftwareType(normalized, input, detectedVendor);

  return {
    rawName: input.trim(),
    rawVendor: rawVendor?.trim() || undefined,
    rawVersion: rawVersion?.trim() || undefined,
    rawComputer: rawComputer?.trim() || undefined,
    normalizedName: normalized || input.trim(),
    vendor: detectedVendor || 'Desconhecido / Não informado',
    version: detectedVersion || 'Não informada',
    edition: detectedEdition || undefined,
    architecture: detectedArchitecture || undefined,
    softwareType,
  };
}

/**
 * Parses multi-format input text from OCS Inventory:
 * 1. Line-by-line software names
 * 2. TSV / Tab-separated (Name \t Version \t Vendor \t Computer) OR (Vendor \t Name \t Version)
 * 3. CSV (Name, Version, Vendor, Computer)
 * 4. Semicolon-separated CSV
 *
 * CRITICAL RULE: 1 line in OCS = 1 individual record in output.
 * Editor (Publisher/Vendor) is never confused with Software Name.
 */
export function parseOcsInput(rawText: string): Array<{
  name: string;
  vendor?: string;
  version?: string;
  computer?: string;
}> {
  if (!rawText || !rawText.trim()) return [];

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length === 0) return [];

  const results: Array<{ name: string; vendor?: string; version?: string; computer?: string }> = [];

  // Determine if line 0 is a header and map column positions
  let startIndex = 0;
  let nameColIdx = -1;
  let vendorColIdx = -1;
  let versionColIdx = -1;
  let computerColIdx = -1;

  const firstLine = lines[0];
  const delimiter = firstLine.includes('\t') ? '\t' : firstLine.includes(';') ? ';' : firstLine.includes(',') ? ',' : null;

  if (delimiter) {
    const rawHeaderTokens = firstLine.split(delimiter).map((t) => t.replace(/^["']|["']$/g, '').trim().toLowerCase());
    const isHeaderRow = rawHeaderTokens.some((t) =>
      /^(software|nome|name|aplicativo|app|programa|publisher|editor|fabricante|vendor|company|version|vers[aã]o|computador|computer|host|device)$/i.test(
        t
      )
    );

    if (isHeaderRow) {
      startIndex = 1;
      rawHeaderTokens.forEach((header, index) => {
        if (/^(software|nome|name|aplicativo|app|programa|title)$/i.test(header) && nameColIdx === -1) {
          nameColIdx = index;
        } else if (/^(publisher|editor|fabricante|vendor|company|developer|fornecedor)$/i.test(header) && vendorColIdx === -1) {
          vendorColIdx = index;
        } else if (/^(version|vers[aã]o|build|ver)$/i.test(header) && versionColIdx === -1) {
          versionColIdx = index;
        } else if (/^(computador|computer|host|hostname|device|maquina|m[aá]quina|pc)$/i.test(header) && computerColIdx === -1) {
          computerColIdx = index;
        }
      });
    }
  }

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];

    // 1. Tab separated line
    if (line.includes('\t')) {
      const parts = line.split('\t').map((p) => p.replace(/^["']|["']$/g, '').trim());
      if (parts.length > 0 && parts.some((p) => p.length > 0)) {
        let name = '';
        let vendor = '';
        let version = '';
        let computer = '';

        if (nameColIdx >= 0 && parts[nameColIdx]) {
          name = parts[nameColIdx];
          vendor = vendorColIdx >= 0 ? parts[vendorColIdx] || '' : '';
          version = versionColIdx >= 0 ? parts[versionColIdx] || '' : '';
          computer = computerColIdx >= 0 ? parts[computerColIdx] || '' : '';
        } else {
          // Standard OCS tab layouts:
          // Format A: Name \t Version \t Publisher \t Computer
          // Format B: Publisher \t Name \t Version \t Computer
          // Check if parts[0] looks like a publisher and parts[1] looks like a software name
          if (parts.length >= 2 && isLikelyPublisherOnly(parts[0]) && !isLikelyPublisherOnly(parts[1])) {
            vendor = parts[0];
            name = parts[1];
            version = parts[2] || '';
            computer = parts[3] || '';
          } else {
            name = parts[0] || '';
            version = parts[1] || '';
            vendor = parts[2] || '';
            computer = parts[3] || '';
          }
        }

        if (name) {
          results.push({
            name,
            vendor: vendor || undefined,
            version: version || undefined,
            computer: computer || undefined,
          });
        }
      }
      continue;
    }

    // 2. Semicolon separated line
    if (line.includes(';') && line.split(';').length >= 2) {
      const parts = line.split(';').map((p) => p.replace(/^["']|["']$/g, '').trim());
      let name = '';
      let vendor = '';
      let version = '';
      let computer = '';

      if (nameColIdx >= 0 && parts[nameColIdx]) {
        name = parts[nameColIdx];
        vendor = vendorColIdx >= 0 ? parts[vendorColIdx] || '' : '';
        version = versionColIdx >= 0 ? parts[versionColIdx] || '' : '';
        computer = computerColIdx >= 0 ? parts[computerColIdx] || '' : '';
      } else if (parts.length >= 2 && isLikelyPublisherOnly(parts[0]) && !isLikelyPublisherOnly(parts[1])) {
        vendor = parts[0];
        name = parts[1];
        version = parts[2] || '';
        computer = parts[3] || '';
      } else {
        name = parts[0] || '';
        version = parts[1] || '';
        vendor = parts[2] || '';
        computer = parts[3] || '';
      }

      if (name) {
        results.push({
          name,
          vendor: vendor || undefined,
          version: version || undefined,
          computer: computer || undefined,
        });
      }
      continue;
    }

    // 3. Comma separated line
    if (line.includes(',') && line.split(',').length >= 2) {
      const parts = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((p) => p.replace(/^["']|["']$/g, '').trim());
      let name = '';
      let vendor = '';
      let version = '';
      let computer = '';

      if (nameColIdx >= 0 && parts[nameColIdx]) {
        name = parts[nameColIdx];
        vendor = vendorColIdx >= 0 ? parts[vendorColIdx] || '' : '';
        version = versionColIdx >= 0 ? parts[versionColIdx] || '' : '';
        computer = computerColIdx >= 0 ? parts[computerColIdx] || '' : '';
      } else if (parts.length >= 2 && isLikelyPublisherOnly(parts[0]) && !isLikelyPublisherOnly(parts[1])) {
        vendor = parts[0];
        name = parts[1];
        version = parts[2] || '';
        computer = parts[3] || '';
      } else {
        name = parts[0] || '';
        version = parts[1] || '';
        vendor = parts[2] || '';
        computer = parts[3] || '';
      }

      if (name) {
        results.push({
          name,
          vendor: vendor || undefined,
          version: version || undefined,
          computer: computer || undefined,
        });
      }
      continue;
    }

    // 4. Plain single line software name (1 OCS line = 1 individual software record)
    results.push({
      name: line,
    });
  }

  return results;
}

/**
 * Helper to test if a token is strictly a corporate publisher name (e.g. "Microsoft Corporation")
 * rather than the full software title (e.g. "AutoCAD 2024")
 */
function isLikelyPublisherOnly(str: string): boolean {
  if (!str) return false;
  const lower = str.toLowerCase().trim();
  return (
    /^(microsoft(\s+corporation)?|adobe(\s+systems)?(\s+inc\.?)?|autodesk(\s+inc\.?)?|google(\s+llc)?|oracle(\s+corporation)?|dassault\s+syst[eè]mes|realtek\s+semiconductor|intel\s+corporation|nvidia\s+corporation|win\.rar\s+gmbh|trimble\s+inc\.?|alludo|corel\s+corporation)$/i.test(
      lower
    )
  );
}
