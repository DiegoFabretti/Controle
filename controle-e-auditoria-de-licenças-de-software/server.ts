import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "15mb" }));

// Server-side Gemini initialization
let ai: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!ai && process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return ai;
}

// =========================================================================
// Persistent Software Database Storage (data/software_database.json)
// =========================================================================

export interface ClassificationHistoryEntry {
  id: string;
  date: string;
  timestamp: string;
  fromClassification?: string;
  toClassification: string;
  user: string;
  notes?: string;
  source?: string;
  origin?: string;
}

export interface SoftwareDatabaseEntry {
  id: string;
  vendor: string;
  normalizedName: string;
  aliases?: string[];
  rawNamePattern?: string;
  category: string;
  softwareType?: string;
  classification: "VERIFICAR_LICENCA" | "LICENCA_EMPRESA" | "SOFTWARE_GRATUITO" | "FORA_DO_ESCOPO" | "MICROSOFT";
  origin: "BASE_INICIAL" | "MANUAL" | "AUTOMATICA" | "REGRA_EMPRESA" | "IMPORTACAO";
  confidence?: "ALTA" | "MEDIA" | "BAIXA" | "Alta" | "Média" | "Baixa";
  reason?: string;
  source?: string;
  notes?: string;
  user?: string;
  version?: string;
  edition?: string;
  createdAt: string;
  updatedAt: string;
  status: "ACTIVE" | "INACTIVE" | "ARCHIVED";
  history: ClassificationHistoryEntry[];
}

export interface CorporateRule {
  id: string;
  vendorPattern: string;
  classification: "VERIFICAR_LICENCA" | "LICENCA_EMPRESA" | "SOFTWARE_GRATUITO" | "FORA_DO_ESCOPO" | "MICROSOFT";
  softwareType?: string;
  reason: string;
  source?: string;
  isActive: boolean;
  user?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LicenseAssignment {
  id: string;
  licenseId: string;
  licenseCode?: string;
  computerName: string;
  assetTag?: string;
  location?: string;
  responsibleUser?: string;
  notes?: string;
  assignedAt: string;
  unassignedAt?: string;
  status: "ACTIVE" | "INACTIVE";
  unassignReason?: string;
  seatNumber?: string;
}

export type LicenseDocumentType =
  | "NOTA_FISCAL"
  | "CONTRATO"
  | "PEDIDO_COMPRA"
  | "CERTIFICADO"
  | "COMPROVANTE"
  | "RENOVACAO"
  | "OUTROS";

export type LicenseDocumentStatus = "OK" | "PENDENTE" | "SEM_DOCUMENTACAO";

export interface LicenseDocument {
  id: string;
  name: string;
  type: LicenseDocumentType;
  uploadDate: string;
  fileSize: number;
  mimeType?: string;
  dataUrl?: string;
  notes?: string;
}

export interface LicenseHistoryEntry {
  id: string;
  date: string;
  timestamp: string;
  action:
    | "CREATED"
    | "UPDATED"
    | "BIND_COMPUTER"
    | "UNBIND_COMPUTER"
    | "QUANTITY_CHANGED"
    | "DOCUMENT_ADDED"
    | "DOCUMENT_REMOVED"
    | "EXPIRED"
    | "REACTIVATED"
    | "DELETED";
  description: string;
  user: string;
  computerName?: string;
  assetTag?: string;
  location?: string;
  responsibleUser?: string;
  details?: string;
}

export interface IndividualLicenseSeat {
  id: string;
  seatNumber: string;
  serial?: string;
  assignedComputer?: string;
  assignedAt?: string;
  notes?: string;
}

export interface SoftwareLicense {
  id: string;
  licenseCode: string;
  softwareName: string;
  vendor: string;
  edition?: string;
  versionCoverage?: string;
  licenseType: "QUANTITY" | "INDIVIDUAL_KEYS";
  totalSeats: number;
  // Fiscal & Documentation fields
  invoiceNumber?: string;
  invoiceSeries?: string;
  invoiceDate?: string;
  supplier?: string;
  purchaseOrder?: string;
  cost?: number;
  contractNumber?: string;
  serialNumber?: string;
  acquisitionDate: string;
  expirationDate?: string | null;
  documents?: LicenseDocument[];
  documentStatus?: LicenseDocumentStatus;
  // Assignments
  assignedComputers: string[];
  assignments?: LicenseAssignment[];
  individualSeats?: IndividualLicenseSeat[];
  status: "ACTIVE" | "INACTIVE" | "EXPIRED";
  notes?: string;
  department?: string;
  user?: string;
  createdAt: string;
  updatedAt: string;
  history: LicenseHistoryEntry[];
}

function computeDocumentStatus(license: Partial<SoftwareLicense>): LicenseDocumentStatus {
  const docs = Array.isArray(license.documents) ? license.documents : [];
  const hasDocs = docs.length > 0;
  const hasInvoice = !!(license.invoiceNumber && license.invoiceNumber.trim());
  const hasContract = !!(license.contractNumber && license.contractNumber.trim());

  if (hasDocs && (hasInvoice || hasContract || docs.some(d => d.type === "NOTA_FISCAL" || d.type === "CONTRATO"))) {
    return "OK";
  }
  if (hasDocs || hasInvoice || hasContract || (license.supplier && license.supplier.trim())) {
    return "PENDENTE";
  }
  return "SEM_DOCUMENTACAO";
}

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "software_database.json");
const RULES_FILE = path.join(DB_DIR, "corporate_rules.json");
const LICENSES_FILE = path.join(DB_DIR, "software_licenses.json");

const EXAMPLE_LICENSES: SoftwareLicense[] = [
  {
    id: "lic-autocad-01",
    licenseCode: "LIC-AUTODESK-001",
    softwareName: "AutoCAD",
    vendor: "Autodesk",
    edition: "AutoCAD 2026 Commercial",
    versionCoverage: "2024-2026",
    licenseType: "QUANTITY",
    totalSeats: 10,
    invoiceNumber: "000123456",
    invoiceSeries: "001",
    invoiceDate: "2025-01-10",
    supplier: "Autodesk Brasil Ltda / Revenda Gold",
    purchaseOrder: "PC-2025-089",
    contractNumber: "CONTRATO-AUTODESK-12345",
    serialNumber: "690-12345678",
    acquisitionDate: "2025-01-15",
    expirationDate: "2026-12-31",
    cost: 45000,
    documents: [
      {
        id: "doc-autocad-nf",
        name: "NF_123456_Autodesk.pdf",
        type: "NOTA_FISCAL",
        uploadDate: "2025-01-15",
        fileSize: 245000,
        mimeType: "application/pdf",
        notes: "Nota Fiscal de Aquisição de Licenciamento Anual",
      },
      {
        id: "doc-autocad-contrato",
        name: "Contrato_Autodesk_2025_2026.pdf",
        type: "CONTRATO",
        uploadDate: "2025-01-15",
        fileSize: 580000,
        mimeType: "application/pdf",
        notes: "Contrato de Subscrição Empresarial",
      },
    ],
    documentStatus: "OK",
    assignedComputers: [],
    individualSeats: [],
    status: "ACTIVE",
    notes: "Contrato corporativo Autodesk Subscription. Renovação anual.",
    department: "Engenharia & Projetos",
    user: "Gestor de TI",
    createdAt: "2025-01-15",
    updatedAt: "2025-01-15",
    history: [
      {
        id: "hist-lic-init-1",
        date: "2025-01-15",
        timestamp: "2025-01-15T10:00:00.000Z",
        action: "CREATED",
        description: "Licença corporativa cadastrada com 10 assentos e documentação comprobatória completa.",
        user: "Gestor de TI",
      },
    ],
  },
  {
    id: "lic-acrobat-01",
    licenseCode: "LIC-ADOBE-002",
    softwareName: "Adobe Acrobat",
    vendor: "Adobe",
    edition: "Acrobat Pro DC",
    versionCoverage: "Todas as versões permitidas pelo contrato",
    licenseType: "QUANTITY",
    totalSeats: 5,
    invoiceNumber: "000984712",
    invoiceSeries: "002",
    invoiceDate: "2025-02-01",
    supplier: "Adobe Enterprise Systems",
    purchaseOrder: "PC-2025-114",
    contractNumber: "ADOBE-VIP-998877",
    serialNumber: "ADOBE-VIP-ENTERPRISE",
    acquisitionDate: "2025-02-01",
    expirationDate: "2026-12-31",
    cost: 12000,
    documents: [
      {
        id: "doc-adobe-cert",
        name: "Certificado_Adobe_VIP_Enterprise.pdf",
        type: "CERTIFICADO",
        uploadDate: "2025-02-01",
        fileSize: 180000,
        mimeType: "application/pdf",
        notes: "Certificado VIP Enterprise de ativação de 5 licenças.",
      },
    ],
    documentStatus: "OK",
    assignedComputers: [],
    individualSeats: [],
    status: "ACTIVE",
    notes: "Assinatura Adobe VIP Enterprise.",
    department: "Diretoria e Jurídico",
    user: "Gestor de TI",
    createdAt: "2025-02-01",
    updatedAt: "2025-02-01",
    history: [
      {
        id: "hist-lic-init-2",
        date: "2025-02-01",
        timestamp: "2025-02-01T10:00:00.000Z",
        action: "CREATED",
        description: "Licença corporativa Adobe cadastrada com 5 assentos.",
        user: "Gestor de TI",
      },
    ],
  },
  {
    id: "lic-winrar-01",
    licenseCode: "LIC-WINRAR-003",
    softwareName: "WinRAR",
    vendor: "win.rar GmbH",
    edition: "WinRAR Corporate License",
    versionCoverage: "Todas as versões permitidas pelo contrato",
    licenseType: "QUANTITY",
    totalSeats: 15,
    invoiceNumber: "INV-DE-88392",
    invoiceDate: "2024-06-10",
    supplier: "win.rar GmbH Germany",
    contractNumber: "WR-CORP-5544",
    serialNumber: "rarreg.key-corp",
    acquisitionDate: "2024-06-10",
    expirationDate: null,
    cost: 3500,
    documents: [
      {
        id: "doc-winrar-key",
        name: "Comprovante_Licenca_WinRAR.pdf",
        type: "COMPROVANTE",
        uploadDate: "2024-06-10",
        fileSize: 95000,
        mimeType: "application/pdf",
        notes: "Chave corporativa de ativação permanente (rarreg.key)",
      },
    ],
    documentStatus: "OK",
    assignedComputers: [],
    individualSeats: [],
    status: "ACTIVE",
    notes: "Licença comercial perpétua para estações de trabalho.",
    department: "TI Corporativa",
    user: "Gestor de TI",
    createdAt: "2024-06-10",
    updatedAt: "2024-06-10",
    history: [
      {
        id: "hist-lic-init-3",
        date: "2024-06-10",
        timestamp: "2024-06-10T10:00:00.000Z",
        action: "CREATED",
        description: "Licença perpétua WinRAR cadastrada com 15 assentos.",
        user: "Gestor de TI",
      },
    ],
  },
];

// New installations start with no company data. Examples are kept only as
// reference data in the source and are never restored into the application.
const SEED_LICENSES: SoftwareLicense[] = [];

function loadLicenses(): SoftwareLicense[] {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (fs.existsSync(LICENSES_FILE)) {
      const data = fs.readFileSync(LICENSES_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
    fs.writeFileSync(LICENSES_FILE, JSON.stringify(SEED_LICENSES, null, 2), "utf-8");
    return SEED_LICENSES;
  } catch (err) {
    console.error("Erro ao carregar licenças:", err);
    return SEED_LICENSES;
  }
}

function saveLicenses(licenses: SoftwareLicense[]): boolean {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(LICENSES_FILE, JSON.stringify(licenses, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Erro ao salvar licenças:", err);
    return false;
  }
}

const SEED_DATABASE: SoftwareDatabaseEntry[] = [];

function loadDatabase(): SoftwareDatabaseEntry[] {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
    fs.writeFileSync(DB_FILE, JSON.stringify([], null, 2), "utf-8");
    return [];
  } catch (err) {
    console.error("Erro ao carregar base de softwares:", err);
    return [];
  }
}

function saveDatabase(entries: SoftwareDatabaseEntry[]): boolean {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(entries, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Erro ao salvar base de softwares:", err);
    return false;
  }
}

function loadCorporateRules(): CorporateRule[] {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    if (fs.existsSync(RULES_FILE)) {
      const data = fs.readFileSync(RULES_FILE, "utf-8").trim();
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    }
    const defaultRules: CorporateRule[] = [];
    fs.writeFileSync(RULES_FILE, JSON.stringify(defaultRules, null, 2), "utf-8");
    return defaultRules;
  } catch (err) {
    console.error("Erro ao carregar regras corporativas:", err);
    return [];
  }
}

function saveCorporateRules(rules: CorporateRule[]): boolean {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(RULES_FILE, JSON.stringify(rules, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Erro ao salvar regras corporativas:", err);
    return false;
  }
}

// In-memory cache synced with disk
let cachedDatabase = loadDatabase();
let cachedRules = loadCorporateRules();

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: new Date().toISOString(), dbCount: cachedDatabase.length, rulesCount: cachedRules.length });
});

// =========================================================================
// Software Database API Endpoints
// =========================================================================

// 1. Get all entries in database
app.get("/api/software-base", (req, res) => {
  try {
    cachedDatabase = loadDatabase();
    res.json({ success: true, count: cachedDatabase.length, entries: cachedDatabase });
  } catch (err: any) {
    res.status(500).json({ error: err.message || "Erro ao obter base de softwares" });
  }
});

// 2. Classify / Upsert single software (with full metadata and history)
app.post("/api/software-base/classify", (req, res) => {
  try {
    const {
      normalizedName,
      rawName,
      aliases,
      vendor,
      category,
      softwareType,
      classification,
      confidence,
      reason,
      source,
      origin,
      status,
      notes,
      user,
      edition,
    } = req.body;

    if (!normalizedName || !classification) {
      return res.status(400).json({ error: "normalizedName e classification são obrigatórios" });
    }

    const today = new Date().toISOString().split("T")[0];
    const nowIso = new Date().toISOString();
    const currentUser = user || "Administrador SAM";

    const cleanNorm = normalizedName.trim();
    const cleanVendor = (vendor || "Desconhecido").trim();

    cachedDatabase = loadDatabase();

    // Check if entry exists by normalizedName
    const existingIndex = cachedDatabase.findIndex(
      (e) => e.normalizedName.toLowerCase() === cleanNorm.toLowerCase()
    );

    let updatedEntry: SoftwareDatabaseEntry;

    if (existingIndex >= 0) {
      const existing = cachedDatabase[existingIndex];
      const previousClass = existing.classification;

      // Add to history if classification changed or if notes/reason provided
      const historyEntry: ClassificationHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        fromClassification: previousClass,
        toClassification: classification,
        user: currentUser,
        notes: notes || reason || (previousClass !== classification ? `Classificação alterada de "${previousClass}" para "${classification}".` : "Atualização de registro"),
        source: source || existing.source,
        origin: origin || "MANUAL",
      };

      const updatedHistory = [historyEntry, ...(existing.history || [])];

      // Merge aliases
      const mergedAliases = Array.from(
        new Set([
          ...(existing.aliases || []),
          ...(Array.isArray(aliases) ? aliases : []),
          ...(rawName ? [rawName] : []),
        ].map((a) => a.trim()).filter(Boolean))
      );

      updatedEntry = {
        ...existing,
        normalizedName: cleanNorm,
        vendor: cleanVendor !== "Desconhecido" ? cleanVendor : existing.vendor,
        aliases: mergedAliases,
        rawNamePattern: rawName || existing.rawNamePattern,
        category: category || existing.category || "Software Geral",
        softwareType: softwareType || existing.softwareType || "Aplicativo",
        classification,
        origin: origin || "MANUAL",
        confidence: confidence || "ALTA",
        reason: reason || existing.reason,
        source: source || existing.source,
        notes: notes !== undefined ? notes : existing.notes,
        user: currentUser,
        edition: edition || existing.edition,
        status: status || existing.status || "ACTIVE",
        updatedAt: today,
        history: updatedHistory,
      };

      cachedDatabase[existingIndex] = updatedEntry;
    } else {
      // Create new entry
      const historyEntry: ClassificationHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        toClassification: classification,
        user: currentUser,
        notes: notes || reason || `Classificação inicial registrada como "${classification}".`,
        source: source || "Registro manual SAM",
        origin: origin || "MANUAL",
      };

      const initialAliases = Array.from(
        new Set([
          cleanNorm,
          ...(Array.isArray(aliases) ? aliases : []),
          ...(rawName ? [rawName] : []),
        ].map((a) => a.trim()).filter(Boolean))
      );

      updatedEntry = {
        id: `db-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        vendor: cleanVendor,
        normalizedName: cleanNorm,
        aliases: initialAliases,
        rawNamePattern: rawName || cleanNorm,
        category: category || "Software Geral",
        softwareType: softwareType || "Aplicativo",
        classification,
        origin: origin || "MANUAL",
        confidence: confidence || "ALTA",
        reason: reason || "Classificado na Base de Conhecimento.",
        source: source || "Administração SAM",
        notes: notes || "",
        user: currentUser,
        edition: edition || undefined,
        createdAt: today,
        updatedAt: today,
        status: status || "ACTIVE",
        history: [historyEntry],
      };

      cachedDatabase = [updatedEntry, ...cachedDatabase];
    }

    saveDatabase(cachedDatabase);

    return res.json({
      success: true,
      entry: updatedEntry,
      totalEntries: cachedDatabase.length,
      entries: cachedDatabase,
    });
  } catch (err: any) {
    console.error("Erro ao classificar software:", err);
    return res.status(500).json({ error: err.message || "Erro ao salvar classificação" });
  }
});

// 3. Batch classify multiple softwares
app.post("/api/software-base/batch-classify", (req, res) => {
  try {
    const { items, classification, notes, user, reason, source, origin } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0 || !classification) {
      return res.status(400).json({ error: "Array de items e classification são obrigatórios" });
    }

    const today = new Date().toISOString().split("T")[0];
    const nowIso = new Date().toISOString();
    const currentUser = user || "Administrador SAM";

    cachedDatabase = loadDatabase();
    const modifiedEntries: SoftwareDatabaseEntry[] = [];

    for (const item of items) {
      const cleanNorm = (typeof item === "string" ? item : item.normalizedName || item.rawName || "").trim();
      if (!cleanNorm) continue;

      const cleanVendor = (typeof item === "object" && item.vendor ? item.vendor : "Desconhecido").trim();
      const itemNotes = (typeof item === "object" && item.notes ? item.notes : notes) || "";

      const existingIndex = cachedDatabase.findIndex(
        (e) => e.normalizedName.toLowerCase() === cleanNorm.toLowerCase()
      );

      if (existingIndex >= 0) {
        const existing = cachedDatabase[existingIndex];
        const previousClass = existing.classification;

        const historyEntry: ClassificationHistoryEntry = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: today,
          timestamp: nowIso,
          fromClassification: previousClass,
          toClassification: classification,
          user: currentUser,
          notes: itemNotes || `Classificação em lote: de "${previousClass}" para "${classification}".`,
          source: source || existing.source,
          origin: origin || "MANUAL",
        };

        const updated: SoftwareDatabaseEntry = {
          ...existing,
          classification,
          origin: (origin as any) || "MANUAL",
          confidence: "ALTA",
          vendor: cleanVendor !== "Desconhecido" ? cleanVendor : existing.vendor,
          notes: itemNotes || existing.notes,
          reason: reason || existing.reason,
          source: source || existing.source,
          user: currentUser,
          updatedAt: today,
          history: [historyEntry, ...(existing.history || [])],
        };

        cachedDatabase[existingIndex] = updated;
        modifiedEntries.push(updated);
      } else {
        const historyEntry: ClassificationHistoryEntry = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: today,
          timestamp: nowIso,
          toClassification: classification,
          user: currentUser,
          notes: itemNotes || `Classificação em lote cadastrada como "${classification}".`,
          source: source || "Lote SAM",
          origin: origin || "MANUAL",
        };

        const newEntry: SoftwareDatabaseEntry = {
          id: `db-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          vendor: cleanVendor,
          normalizedName: cleanNorm,
          aliases: [cleanNorm],
          rawNamePattern: cleanNorm,
          category: (typeof item === "object" && item.category) || "Software Geral",
          softwareType: (typeof item === "object" && item.softwareType) || "Aplicativo",
          classification,
          origin: (origin as any) || "MANUAL",
          confidence: "ALTA",
          reason: reason || "Classificação em lote corporativa.",
          source: source || "Administrador SAM",
          notes: itemNotes,
          user: currentUser,
          createdAt: today,
          updatedAt: today,
          status: "ACTIVE",
          history: [historyEntry],
        };

        cachedDatabase = [newEntry, ...cachedDatabase];
        modifiedEntries.push(newEntry);
      }
    }

    saveDatabase(cachedDatabase);

    return res.json({
      success: true,
      modifiedCount: modifiedEntries.length,
      entries: cachedDatabase,
    });
  } catch (err: any) {
    console.error("Erro na classificação em lote:", err);
    return res.status(500).json({ error: err.message || "Erro ao processar lote" });
  }
});

// 4. Update entry by ID
app.put("/api/software-base/:id", (req, res) => {
  try {
    const { id } = req.params;
    const {
      normalizedName,
      vendor,
      aliases,
      category,
      softwareType,
      classification,
      confidence,
      reason,
      source,
      notes,
      user,
      status,
      origin,
    } = req.body;

    cachedDatabase = loadDatabase();
    const index = cachedDatabase.findIndex((e) => e.id === id);

    if (index >= 0) {
      const existing = cachedDatabase[index];
      const today = new Date().toISOString().split("T")[0];
      const currentUser = user || "Administrador SAM";

      const previousClass = existing.classification;
      const historyEntry: ClassificationHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: new Date().toISOString(),
        fromClassification: previousClass,
        toClassification: classification || previousClass,
        user: currentUser,
        notes: notes || reason || (previousClass !== classification ? `Classificação alterada de "${previousClass}" para "${classification}".` : "Edição de dados cadastrais."),
        source: source || existing.source,
        origin: origin || "MANUAL",
      };

      const updated: SoftwareDatabaseEntry = {
        ...existing,
        normalizedName: normalizedName ? normalizedName.trim() : existing.normalizedName,
        vendor: vendor ? vendor.trim() : existing.vendor,
        aliases: Array.isArray(aliases) ? aliases : existing.aliases,
        category: category || existing.category,
        softwareType: softwareType || existing.softwareType || "Aplicativo",
        classification: classification || existing.classification,
        confidence: confidence || existing.confidence || "ALTA",
        reason: reason !== undefined ? reason : existing.reason,
        source: source !== undefined ? source : existing.source,
        notes: notes !== undefined ? notes : existing.notes,
        user: currentUser,
        origin: origin || "MANUAL",
        status: status || existing.status || "ACTIVE",
        updatedAt: today,
        history: [historyEntry, ...(existing.history || [])],
      };

      cachedDatabase[index] = updated;
      saveDatabase(cachedDatabase);

      return res.json({ success: true, entry: updated, entries: cachedDatabase });
    }

    return res.status(404).json({ error: "Registro não encontrado" });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// 5. Delete entry by ID
app.delete("/api/software-base/:id", (req, res) => {
  try {
    const { id } = req.params;
    cachedDatabase = loadDatabase();
    cachedDatabase = cachedDatabase.filter((e) => e.id !== id);
    saveDatabase(cachedDatabase);
    return res.json({ success: true, entries: cachedDatabase });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// 6. Reset to default
app.post("/api/software-base/reset", (req, res) => {
  try {
    cachedDatabase = [...SEED_DATABASE];
    saveDatabase(cachedDatabase);
    return res.json({ success: true, entries: cachedDatabase });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// 7. Import base with duplicate strategy: IGNORE, UPDATE, KEEP
app.post("/api/software-base/import", (req, res) => {
  try {
    const { entries, duplicateStrategy = "UPDATE", user = "Importação" } = req.body;
    if (!Array.isArray(entries)) {
      return res.status(400).json({ error: "entries deve ser um array" });
    }

    cachedDatabase = loadDatabase();
    const today = new Date().toISOString().split("T")[0];
    const nowIso = new Date().toISOString();

    const dbMap = new Map(cachedDatabase.map((e) => [e.normalizedName.toLowerCase().trim(), e]));
    let addedCount = 0;
    let updatedCount = 0;
    let ignoredCount = 0;

    for (const rawEntry of entries) {
      const normName = (rawEntry.normalizedName || rawEntry.software_normalizado || rawEntry.software || rawEntry.nome || "").trim();
      if (!normName) continue;

      const normKey = normName.toLowerCase();
      const existing = dbMap.get(normKey);

      const vendor = (rawEntry.vendor || rawEntry.fabricante || (existing ? existing.vendor : "Desconhecido")).trim();
      const classification = rawEntry.classification || rawEntry.classificacao_sugerida || rawEntry.classificacao || "VERIFICAR_LICENCA";
      const softwareType = rawEntry.softwareType || rawEntry.tipo_software || rawEntry.tipo || "Aplicativo";
      const confidence = (rawEntry.confidence || rawEntry.confianca || "ALTA").toUpperCase();
      const reason = rawEntry.reason || rawEntry.motivo || "Importado via arquivo de base.";
      const source = rawEntry.source || rawEntry.fonte || "Importação CSV/XLSX";
      const origin = rawEntry.origin || "IMPORTACAO";
      const rawAliases = rawEntry.aliases || rawEntry.padroes || [];
      const aliasesList: string[] = Array.isArray(rawAliases)
        ? rawAliases
        : typeof rawAliases === "string"
        ? rawAliases.split(",").map((s: string) => s.trim()).filter(Boolean)
        : [];

      if (existing) {
        if (duplicateStrategy === "IGNORE") {
          ignoredCount++;
          continue;
        } else if (duplicateStrategy === "UPDATE") {
          const historyEntry: ClassificationHistoryEntry = {
            id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            date: today,
            timestamp: nowIso,
            fromClassification: existing.classification,
            toClassification: classification,
            user,
            notes: `Atualizado por importação (${source})`,
            source,
            origin,
          };

          const mergedAliases = Array.from(new Set([...(existing.aliases || []), ...aliasesList, normName]));

          const updated: SoftwareDatabaseEntry = {
            ...existing,
            vendor: vendor !== "Desconhecido" ? vendor : existing.vendor,
            aliases: mergedAliases,
            softwareType,
            classification,
            confidence: (confidence as any),
            reason,
            source,
            origin: "IMPORTACAO",
            updatedAt: today,
            history: [historyEntry, ...(existing.history || [])],
          };

          dbMap.set(normKey, updated);
          updatedCount++;
        } else {
          // KEEP - do not modify existing
          ignoredCount++;
        }
      } else {
        // New entry
        const historyEntry: ClassificationHistoryEntry = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: today,
          timestamp: nowIso,
          toClassification: classification,
          user,
          notes: `Cadastrado por importação (${source})`,
          source,
          origin,
        };

        const newEntry: SoftwareDatabaseEntry = {
          id: `db-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          vendor,
          normalizedName: normName,
          aliases: Array.from(new Set([normName, ...aliasesList])),
          category: rawEntry.category || "Software Geral",
          softwareType,
          classification,
          origin: "IMPORTACAO",
          confidence: (confidence as any),
          reason,
          source,
          notes: rawEntry.notes || "",
          user,
          createdAt: today,
          updatedAt: today,
          status: "ACTIVE",
          history: [historyEntry],
        };

        dbMap.set(normKey, newEntry);
        addedCount++;
      }
    }

    cachedDatabase = Array.from(dbMap.values());
    saveDatabase(cachedDatabase);

    return res.json({
      success: true,
      addedCount,
      updatedCount,
      ignoredCount,
      totalCount: cachedDatabase.length,
      entries: cachedDatabase,
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// Software Licenses API Endpoints (Gestão de Licenças Corporativas)
// =========================================================================

let cachedLicenses: SoftwareLicense[] = [];

app.get("/api/licenses", (req, res) => {
  try {
    cachedLicenses = loadLicenses();
    res.json({ success: true, count: cachedLicenses.length, licenses: cachedLicenses });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/licenses", (req, res) => {
  try {
    const raw = req.body;
    if (!raw.softwareName || !raw.vendor) {
      return res.status(400).json({ error: "softwareName e vendor são obrigatórios" });
    }

    cachedLicenses = loadLicenses();
    const today = new Date().toISOString().split("T")[0];
    const nowIso = new Date().toISOString();

    const licenseId = raw.id || `lic-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const existingIndex = cachedLicenses.findIndex((l) => l.id === licenseId);

    const totalSeats = Number(raw.totalSeats) >= 0 ? Number(raw.totalSeats) : 1;
    const licenseCode = raw.licenseCode || `LIC-${raw.softwareName.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8)}-${Math.floor(100 + Math.random() * 900)}`;

    let license: SoftwareLicense;

    if (existingIndex >= 0) {
      const existing = cachedLicenses[existingIndex];
      const prevSeats = existing.totalSeats;
      const historyEvents: LicenseHistoryEntry[] = [...(existing.history || [])];

      if (prevSeats !== totalSeats) {
        historyEvents.unshift({
          id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: today,
          timestamp: nowIso,
          action: "QUANTITY_CHANGED",
          description: `Quantidade de assentos alterada de ${prevSeats} para ${totalSeats}.`,
          user: raw.user || "Administrador SAM",
        });
      }

      historyEvents.unshift({
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "UPDATED",
        description: `Licença atualizada (${raw.edition || raw.softwareName}).`,
        user: raw.user || "Administrador SAM",
      });

      const updatedDocs = Array.isArray(raw.documents) ? raw.documents : existing.documents || [];
      const updatedInvoiceNum = raw.invoiceNumber !== undefined ? raw.invoiceNumber : existing.invoiceNumber;
      const updatedInvoiceSeries = raw.invoiceSeries !== undefined ? raw.invoiceSeries : existing.invoiceSeries;
      const updatedInvoiceDate = raw.invoiceDate !== undefined ? raw.invoiceDate : existing.invoiceDate;
      const updatedSupplier = raw.supplier !== undefined ? raw.supplier : existing.supplier;
      const updatedPurchaseOrder = raw.purchaseOrder !== undefined ? raw.purchaseOrder : existing.purchaseOrder;

      license = {
        ...existing,
        licenseCode,
        softwareName: raw.softwareName.trim(),
        vendor: raw.vendor.trim(),
        edition: raw.edition || "",
        versionCoverage: raw.versionCoverage || "Todas as versões permitidas pelo contrato",
        licenseType: raw.licenseType || existing.licenseType || "QUANTITY",
        totalSeats,
        invoiceNumber: updatedInvoiceNum,
        invoiceSeries: updatedInvoiceSeries,
        invoiceDate: updatedInvoiceDate,
        supplier: updatedSupplier,
        purchaseOrder: updatedPurchaseOrder,
        contractNumber: raw.contractNumber !== undefined ? raw.contractNumber : existing.contractNumber || "",
        serialNumber: raw.serialNumber !== undefined ? raw.serialNumber : existing.serialNumber || "",
        acquisitionDate: raw.acquisitionDate || existing.acquisitionDate || today,
        expirationDate: raw.expirationDate !== undefined ? raw.expirationDate : existing.expirationDate || null,
        documents: updatedDocs,
        documentStatus: computeDocumentStatus({
          documents: updatedDocs,
          invoiceNumber: updatedInvoiceNum,
          contractNumber: raw.contractNumber !== undefined ? raw.contractNumber : existing.contractNumber,
          supplier: updatedSupplier,
        }),
        assignedComputers: Array.isArray(raw.assignedComputers) ? raw.assignedComputers : existing.assignedComputers,
        individualSeats: Array.isArray(raw.individualSeats) ? raw.individualSeats : existing.individualSeats,
        status: raw.status || (raw.expirationDate && raw.expirationDate < today ? "EXPIRED" : "ACTIVE"),
        notes: raw.notes !== undefined ? raw.notes : existing.notes,
        cost: raw.cost !== undefined ? Number(raw.cost) : existing.cost,
        department: raw.department || existing.department,
        user: raw.user || existing.user,
        updatedAt: today,
        history: historyEvents,
      };

      cachedLicenses[existingIndex] = license;
    } else {
      const newHistory: LicenseHistoryEntry = {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "CREATED",
        description: `Licença corporativa cadastrada com ${totalSeats} assento(s).`,
        user: raw.user || "Administrador SAM",
      };

      const newDocs = Array.isArray(raw.documents) ? raw.documents : [];
      const newInvoiceNum = raw.invoiceNumber || "";
      const newContractNum = raw.contractNumber || "";
      const newSupplier = raw.supplier || "";

      license = {
        id: licenseId,
        licenseCode,
        softwareName: raw.softwareName.trim(),
        vendor: raw.vendor.trim(),
        edition: raw.edition || "",
        versionCoverage: raw.versionCoverage || "Todas as versões permitidas pelo contrato",
        licenseType: raw.licenseType || "QUANTITY",
        totalSeats,
        invoiceNumber: newInvoiceNum,
        invoiceSeries: raw.invoiceSeries || "",
        invoiceDate: raw.invoiceDate || "",
        supplier: newSupplier,
        purchaseOrder: raw.purchaseOrder || "",
        contractNumber: newContractNum,
        serialNumber: raw.serialNumber || "",
        acquisitionDate: raw.acquisitionDate || today,
        expirationDate: raw.expirationDate || null,
        documents: newDocs,
        documentStatus: computeDocumentStatus({
          documents: newDocs,
          invoiceNumber: newInvoiceNum,
          contractNumber: newContractNum,
          supplier: newSupplier,
        }),
        assignedComputers: Array.isArray(raw.assignedComputers) ? raw.assignedComputers : [],
        individualSeats: Array.isArray(raw.individualSeats) ? raw.individualSeats : [],
        status: raw.status || (raw.expirationDate && raw.expirationDate < today ? "EXPIRED" : "ACTIVE"),
        notes: raw.notes || "",
        cost: raw.cost !== undefined ? Number(raw.cost) : undefined,
        department: raw.department || "Geral",
        user: raw.user || "Administrador SAM",
        createdAt: today,
        updatedAt: today,
        history: [newHistory],
      };

      cachedLicenses.unshift(license);
    }

    saveLicenses(cachedLicenses);
    res.json({ success: true, license, licenses: cachedLicenses });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Add document attachment to a license
app.post("/api/licenses/:id/documents", (req, res) => {
  try {
    const { id } = req.params;
    const { name, type = "OUTROS", fileSize = 0, mimeType, dataUrl, notes, user = "Administrador SAM" } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Nome do documento é obrigatório" });
    }

    cachedLicenses = loadLicenses();
    const targetIdx = cachedLicenses.findIndex((l) => l.id === id);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Licença não encontrada" });
    }

    const license = cachedLicenses[targetIdx];
    const today = new Date().toISOString().split("T")[0];
    const nowIso = new Date().toISOString();

    if (!Array.isArray(license.documents)) {
      license.documents = [];
    }

    const newDoc: LicenseDocument = {
      id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      type: type || "OUTROS",
      uploadDate: today,
      fileSize: Number(fileSize) || 0,
      mimeType: mimeType || undefined,
      dataUrl: dataUrl || undefined,
      notes: notes || undefined,
    };

    license.documents.unshift(newDoc);
    license.documentStatus = computeDocumentStatus(license);

    license.history = [
      {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "DOCUMENT_ADDED",
        description: `Documento "${newDoc.name}" (${newDoc.type}) anexado à licença.`,
        user,
        details: notes,
      },
      ...(license.history || []),
    ];

    license.updatedAt = today;
    cachedLicenses[targetIdx] = license;
    saveLicenses(cachedLicenses);

    res.json({ success: true, license, licenses: cachedLicenses, document: newDoc });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete document attachment from a license
app.delete("/api/licenses/:id/documents/:docId", (req, res) => {
  try {
    const { id, docId } = req.params;
    const { user = "Administrador SAM" } = req.body || {};

    cachedLicenses = loadLicenses();
    const targetIdx = cachedLicenses.findIndex((l) => l.id === id);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Licença não encontrada" });
    }

    const license = cachedLicenses[targetIdx];
    const today = new Date().toISOString().split("T")[0];
    const nowIso = new Date().toISOString();

    const docIndex = (license.documents || []).findIndex((d) => d.id === docId);
    if (docIndex === -1) {
      return res.status(404).json({ error: "Documento não encontrado" });
    }

    const removedDoc = license.documents![docIndex];
    license.documents!.splice(docIndex, 1);
    license.documentStatus = computeDocumentStatus(license);

    license.history = [
      {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "DOCUMENT_REMOVED",
        description: `Documento "${removedDoc.name}" removido da licença.`,
        user,
      },
      ...(license.history || []),
    ];

    license.updatedAt = today;
    cachedLicenses[targetIdx] = license;
    saveLicenses(cachedLicenses);

    res.json({ success: true, license, licenses: cachedLicenses });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Bind computer to a license
app.post("/api/licenses/:id/bind", (req, res) => {
  try {
    const { id } = req.params;
    const {
      computerName,
      assetTag,
      location,
      responsibleUser,
      notes,
      user = "Administrador SAM",
      seatNumber,
    } = req.body;

    if (!computerName || typeof computerName !== "string" || !computerName.trim()) {
      return res.status(400).json({ error: "computerName é obrigatório" });
    }

    const cleanComp = computerName.trim();
    cachedLicenses = loadLicenses();
    const targetIdx = cachedLicenses.findIndex((l) => l.id === id);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Licença não encontrada" });
    }

    const license = cachedLicenses[targetIdx];
    const today = new Date().toISOString().split("T")[0];
    const nowIso = new Date().toISOString();

    if (!Array.isArray(license.assignments)) {
      license.assignments = [];
    }

    // Check if an active assignment already exists for this computer on this license
    const existingActiveIdx = license.assignments.findIndex(
      (a) => a.status === "ACTIVE" && a.computerName.toLowerCase() === cleanComp.toLowerCase()
    );

    let assignmentId = `asgn-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    if (existingActiveIdx >= 0) {
      // Update existing active assignment
      const existing = license.assignments[existingActiveIdx];
      assignmentId = existing.id;
      existing.assetTag = assetTag !== undefined ? assetTag : existing.assetTag;
      existing.location = location !== undefined ? location : existing.location;
      existing.responsibleUser = responsibleUser !== undefined ? responsibleUser : existing.responsibleUser;
      existing.notes = notes !== undefined ? notes : existing.notes;
      existing.seatNumber = seatNumber || existing.seatNumber;
    } else {
      // Create new active assignment
      const newAssignment: LicenseAssignment = {
        id: assignmentId,
        licenseId: license.id,
        licenseCode: license.licenseCode,
        computerName: cleanComp,
        assetTag: assetTag || "",
        location: location || "",
        responsibleUser: responsibleUser || "",
        notes: notes || "",
        assignedAt: nowIso,
        status: "ACTIVE",
        seatNumber: seatNumber || undefined,
      };
      license.assignments.push(newAssignment);
    }

    // Refresh assignedComputers list from active assignments
    const activeCompNames = Array.from(
      new Set(
        license.assignments
          .filter((a) => a.status === "ACTIVE")
          .map((a) => a.computerName)
      )
    );
    license.assignedComputers = activeCompNames;

    // If individual seats exist, update or assign seat
    if (Array.isArray(license.individualSeats) && license.individualSeats.length > 0) {
      if (seatNumber) {
        const seat = license.individualSeats.find((s) => s.seatNumber === seatNumber || s.id === seatNumber);
        if (seat) {
          seat.assignedComputer = cleanComp;
          seat.assignedAt = nowIso;
        }
      } else {
        const availableSeat = license.individualSeats.find((s) => !s.assignedComputer);
        if (availableSeat) {
          availableSeat.assignedComputer = cleanComp;
          availableSeat.assignedAt = nowIso;
        }
      }
    }

    const descParts = [`Computador "${cleanComp}" vinculado à licença ${license.licenseCode}.`];
    if (assetTag) descParts.push(`Plaqueta: ${assetTag}`);
    if (location) descParts.push(`Local: ${location}`);
    if (responsibleUser) descParts.push(`Resp: ${responsibleUser}`);

    license.history = [
      {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "BIND_COMPUTER",
        description: descParts.join(" | "),
        user,
        computerName: cleanComp,
        assetTag: assetTag || undefined,
        location: location || undefined,
        responsibleUser: responsibleUser || undefined,
        details: notes,
      },
      ...(license.history || []),
    ];

    license.updatedAt = today;
    cachedLicenses[targetIdx] = license;
    saveLicenses(cachedLicenses);

    res.json({ success: true, license, licenses: cachedLicenses, assignmentId });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Update assignment patrimonial details
app.put("/api/licenses/:id/assignments/:assignmentId", (req, res) => {
  try {
    const { id, assignmentId } = req.params;
    const { assetTag, location, responsibleUser, notes, user = "Administrador SAM" } = req.body;

    cachedLicenses = loadLicenses();
    const targetIdx = cachedLicenses.findIndex((l) => l.id === id);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Licença não encontrada" });
    }

    const license = cachedLicenses[targetIdx];
    if (!Array.isArray(license.assignments)) {
      license.assignments = [];
    }

    const asgnIdx = license.assignments.findIndex((a) => a.id === assignmentId);
    if (asgnIdx === -1) {
      return res.status(404).json({ error: "Vínculo não encontrado" });
    }

    const asgn = license.assignments[asgnIdx];
    if (assetTag !== undefined) asgn.assetTag = assetTag;
    if (location !== undefined) asgn.location = location;
    if (responsibleUser !== undefined) asgn.responsibleUser = responsibleUser;
    if (notes !== undefined) asgn.notes = notes;

    const today = new Date().toISOString().split("T")[0];
    const nowIso = new Date().toISOString();

    license.history = [
      {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "UPDATED",
        description: `Dados patrimoniais do vínculo (${asgn.computerName}) atualizados. Plaqueta: ${asgn.assetTag || "N/A"}, Local: ${asgn.location || "N/A"}, Resp: ${asgn.responsibleUser || "N/A"}.`,
        user,
        computerName: asgn.computerName,
        assetTag: asgn.assetTag,
        location: asgn.location,
        responsibleUser: asgn.responsibleUser,
        details: notes,
      },
      ...(license.history || []),
    ];

    license.updatedAt = today;
    cachedLicenses[targetIdx] = license;
    saveLicenses(cachedLicenses);

    res.json({ success: true, license, licenses: cachedLicenses, assignment: asgn });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Unbind computer from a license
app.post("/api/licenses/:id/unbind", (req, res) => {
  try {
    const { id } = req.params;
    const { computerName, user = "Administrador SAM", reason = "Desvinculação manual pelo gestor" } = req.body;
    if (!computerName || typeof computerName !== "string" || !computerName.trim()) {
      return res.status(400).json({ error: "computerName é obrigatório" });
    }

    const cleanComp = computerName.trim();
    cachedLicenses = loadLicenses();
    const targetIdx = cachedLicenses.findIndex((l) => l.id === id);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Licença não encontrada" });
    }

    const license = cachedLicenses[targetIdx];
    const today = new Date().toISOString().split("T")[0];
    const nowIso = new Date().toISOString();

    // Mark matching active assignments as INACTIVE
    let unassignedTag: string | undefined;
    let unassignedLoc: string | undefined;
    let unassignedResp: string | undefined;

    if (Array.isArray(license.assignments)) {
      for (const asgn of license.assignments) {
        if (
          asgn.status === "ACTIVE" &&
          asgn.computerName.toLowerCase() === cleanComp.toLowerCase()
        ) {
          asgn.status = "INACTIVE";
          asgn.unassignedAt = nowIso;
          asgn.unassignReason = reason;
          unassignedTag = asgn.assetTag;
          unassignedLoc = asgn.location;
          unassignedResp = asgn.responsibleUser;
        }
      }
    }

    // Refresh active assignedComputers list
    license.assignedComputers = (license.assignedComputers || []).filter(
      (c) => c.toLowerCase() !== cleanComp.toLowerCase()
    );

    if (Array.isArray(license.individualSeats)) {
      for (const seat of license.individualSeats) {
        if (seat.assignedComputer?.toLowerCase() === cleanComp.toLowerCase()) {
          seat.assignedComputer = undefined;
          seat.assignedAt = undefined;
        }
      }
    }

    license.history = [
      {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "UNBIND_COMPUTER",
        description: `Computador "${cleanComp}" desvinculado da licença ${license.licenseCode}. Motivo: ${reason}.`,
        user,
        computerName: cleanComp,
        assetTag: unassignedTag,
        location: unassignedLoc,
        responsibleUser: unassignedResp,
        details: reason,
      },
      ...(license.history || []),
    ];

    license.updatedAt = today;
    cachedLicenses[targetIdx] = license;
    saveLicenses(cachedLicenses);

    res.json({ success: true, license, licenses: cachedLicenses });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Delete license
app.delete("/api/licenses/:id", (req, res) => {
  try {
    const { id } = req.params;
    cachedLicenses = loadLicenses().filter((l) => l.id !== id);
    saveLicenses(cachedLicenses);
    res.json({ success: true, count: cachedLicenses.length, licenses: cachedLicenses });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Reset licenses to default seed
app.post("/api/licenses/reset-default", (req, res) => {
  try {
    cachedLicenses = [...SEED_LICENSES];
    saveLicenses(cachedLicenses);
    res.json({ success: true, count: cachedLicenses.length, licenses: cachedLicenses });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// Corporate Rules API Endpoints
// =========================================================================

app.get("/api/corporate-rules", (req, res) => {
  try {
    cachedRules = loadCorporateRules();
    res.json({ success: true, count: cachedRules.length, rules: cachedRules });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/corporate-rules", (req, res) => {
  try {
    const { vendorPattern, classification, reason, source, softwareType, isActive = true, user = "Administrador SAM" } = req.body;
    if (!vendorPattern || !classification) {
      return res.status(400).json({ error: "vendorPattern e classification são obrigatórios" });
    }

    cachedRules = loadCorporateRules();
    const today = new Date().toISOString().split("T")[0];

    const existingIndex = cachedRules.findIndex(
      (r) => r.vendorPattern.toLowerCase() === vendorPattern.trim().toLowerCase()
    );

    let updatedRule: CorporateRule;
    if (existingIndex >= 0) {
      updatedRule = {
        ...cachedRules[existingIndex],
        classification,
        reason: reason || cachedRules[existingIndex].reason,
        source: source || cachedRules[existingIndex].source,
        softwareType: softwareType || cachedRules[existingIndex].softwareType,
        isActive: isActive !== undefined ? isActive : cachedRules[existingIndex].isActive,
        user,
        updatedAt: today,
      };
      cachedRules[existingIndex] = updatedRule;
    } else {
      updatedRule = {
        id: `rule-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        vendorPattern: vendorPattern.trim(),
        classification,
        softwareType: softwareType || "Aplicativo",
        reason: reason || `Regra corporativa para ${vendorPattern}.`,
        source: source || "Política de TI",
        isActive,
        user,
        createdAt: today,
        updatedAt: today,
      };
      cachedRules.push(updatedRule);
    }

    saveCorporateRules(cachedRules);
    res.json({ success: true, rule: updatedRule, rules: cachedRules });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/corporate-rules/:id", (req, res) => {
  try {
    const { id } = req.params;
    cachedRules = loadCorporateRules().filter((r) => r.id !== id);
    saveCorporateRules(cachedRules);
    res.json({ success: true, rules: cachedRules });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// =========================================================================
// Gemini AI Online Analysis Endpoint
// =========================================================================

app.post("/api/analyze-software-ai", async (req, res) => {
  try {
    const { softwareList } = req.body;
    if (!softwareList || !Array.isArray(softwareList) || softwareList.length === 0) {
      return res.status(400).json({ error: "softwareList array is required" });
    }

    const gemini = getGeminiClient();
    if (!gemini) {
      return res.status(503).json({
        error: "Serviço de IA não configurado ou chave GEMINI_API_KEY ausente.",
      });
    }

    const itemsToProcess = softwareList.slice(0, 25);

    const prompt = `Você é um auditor sênior de conformidade e licenciamento de software corporativo (IT Asset Management - SAM).
Analise a seguinte lista de softwares instalados coletados de computadores empresariais via OCS Inventory.

Regras de classificação estritas (utilize APENAS uma destas 4 opções):
1. "MICROSOFT": Se o software for da Microsoft (Windows, Office, Teams, .NET, Visual Studio, Edge, SQL Server, etc.).
2. "SOFTWARE_GRATUITO": Softwares 100% livres/open source ou freeware sem restrição comercial para empresas (VLC, 7-Zip, Notepad++, Firefox, GIMP, LibreOffice, OBS Studio, etc.).
3. "LICENCA_EMPRESA": Software comercial amplamente disponibilizado pela empresa ou padronizado.
4. "VERIFICAR_LICENCA": Softwares pagos para empresas (AutoCAD, Photoshop, Acrobat Pro, CorelDRAW, SolidWorks, SketchUp Pro, JetBrains), freemium/shareware empresarial (TeamViewer, AnyDesk, WinRAR corporativo, Docker Desktop, Oracle Java JDK, CCleaner empresarial, Postman) ou softwares desconhecidos/ambíguos que exigem verificação de licença válida pela empresa.

NUNCA use termos acusatórios como "pirata" ou "ilegal". Seja conservador, técnico e profissional.

Lista para analisar:
${JSON.stringify(itemsToProcess, null, 2)}

Retorne um array JSON com os resultados detalhados para cada item.`;

    const response = await gemini.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              rawName: { type: Type.STRING, description: "Nome original enviado" },
              normalizedName: { type: Type.STRING, description: "Nome limpo e padronizado do software" },
              vendor: { type: Type.STRING, description: "Fabricante do software" },
              category: { type: Type.STRING, description: "Categoria (Ex: CAD, Design, Utilitário, Dev, Navegador, etc.)" },
              classification: {
                type: Type.STRING,
                description: "Uma destas: MICROSOFT, SOFTWARE_GRATUITO, LICENCA_EMPRESA, VERIFICAR_LICENCA",
              },
              confidence: {
                type: Type.STRING,
                description: "Alta, Média ou Baixa",
              },
              reason: { type: Type.STRING, description: "Motivo claro da classificação" },
              observation: { type: Type.STRING, description: "Observações sobre o modelo de licenciamento empresarial" },
              suggestedAction: {
                type: Type.STRING,
                description: "Uma destas: Nenhuma ação necessária, Verificar licença, Solicitar comprovação de licença, Solicitar autorização ao gestor, Avaliar desinstalação, Verificar manualmente",
              },
              sourceRef: { type: Type.STRING, description: "Referência ou documentação do fabricante/licença" },
            },
            required: [
              "rawName",
              "normalizedName",
              "vendor",
              "category",
              "classification",
              "confidence",
              "reason",
              "observation",
              "suggestedAction",
            ],
          },
        },
      },
    });

    const parsed = JSON.parse(response.text || "[]");
    return res.json({ results: parsed });
  } catch (error: any) {
    console.error("Erro ao analisar com Gemini:", error);
    return res.status(500).json({ error: error?.message || "Falha ao processar análise com IA." });
  }
});

// Start Vite / Express server
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const host = process.env.HOST || "127.0.0.1";
  app.listen(PORT, host, () => {
    console.log(`Server listening on http://${host}:${PORT}`);
  });
}

startServer();
