var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server.ts
var server_exports = {};
module.exports = __toCommonJS(server_exports);
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_fs = __toESM(require("fs"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json({ limit: "15mb" }));
var ai = null;
function getGeminiClient() {
  if (!ai && process.env.GEMINI_API_KEY) {
    ai = new import_genai.GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build"
        }
      }
    });
  }
  return ai;
}
function computeDocumentStatus(license) {
  const docs = Array.isArray(license.documents) ? license.documents : [];
  const hasDocs = docs.length > 0;
  const hasInvoice = !!(license.invoiceNumber && license.invoiceNumber.trim());
  const hasContract = !!(license.contractNumber && license.contractNumber.trim());
  if (hasDocs && (hasInvoice || hasContract || docs.some((d) => d.type === "NOTA_FISCAL" || d.type === "CONTRATO"))) {
    return "OK";
  }
  if (hasDocs || hasInvoice || hasContract || license.supplier && license.supplier.trim()) {
    return "PENDENTE";
  }
  return "SEM_DOCUMENTACAO";
}
var DB_DIR = import_path.default.join(process.cwd(), "data");
var DB_FILE = import_path.default.join(DB_DIR, "software_database.json");
var RULES_FILE = import_path.default.join(DB_DIR, "corporate_rules.json");
var LICENSES_FILE = import_path.default.join(DB_DIR, "software_licenses.json");
var SEED_LICENSES = [];
function loadLicenses() {
  try {
    if (!import_fs.default.existsSync(DB_DIR)) {
      import_fs.default.mkdirSync(DB_DIR, { recursive: true });
    }
    if (import_fs.default.existsSync(LICENSES_FILE)) {
      const data = import_fs.default.readFileSync(LICENSES_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
    import_fs.default.writeFileSync(LICENSES_FILE, JSON.stringify(SEED_LICENSES, null, 2), "utf-8");
    return SEED_LICENSES;
  } catch (err) {
    console.error("Erro ao carregar licen\xE7as:", err);
    return SEED_LICENSES;
  }
}
function saveLicenses(licenses) {
  try {
    if (!import_fs.default.existsSync(DB_DIR)) {
      import_fs.default.mkdirSync(DB_DIR, { recursive: true });
    }
    import_fs.default.writeFileSync(LICENSES_FILE, JSON.stringify(licenses, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Erro ao salvar licen\xE7as:", err);
    return false;
  }
}
var SEED_DATABASE = [];
function loadDatabase() {
  try {
    if (!import_fs.default.existsSync(DB_DIR)) {
      import_fs.default.mkdirSync(DB_DIR, { recursive: true });
    }
    if (import_fs.default.existsSync(DB_FILE)) {
      const data = import_fs.default.readFileSync(DB_FILE, "utf-8");
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
    import_fs.default.writeFileSync(DB_FILE, JSON.stringify([], null, 2), "utf-8");
    return [];
  } catch (err) {
    console.error("Erro ao carregar base de softwares:", err);
    return [];
  }
}
function saveDatabase(entries) {
  try {
    if (!import_fs.default.existsSync(DB_DIR)) {
      import_fs.default.mkdirSync(DB_DIR, { recursive: true });
    }
    import_fs.default.writeFileSync(DB_FILE, JSON.stringify(entries, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Erro ao salvar base de softwares:", err);
    return false;
  }
}
function loadCorporateRules() {
  try {
    if (!import_fs.default.existsSync(DB_DIR)) {
      import_fs.default.mkdirSync(DB_DIR, { recursive: true });
    }
    if (import_fs.default.existsSync(RULES_FILE)) {
      const data = import_fs.default.readFileSync(RULES_FILE, "utf-8").trim();
      if (data) {
        const parsed = JSON.parse(data);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    }
    const defaultRules = [];
    import_fs.default.writeFileSync(RULES_FILE, JSON.stringify(defaultRules, null, 2), "utf-8");
    return defaultRules;
  } catch (err) {
    console.error("Erro ao carregar regras corporativas:", err);
    return [];
  }
}
function saveCorporateRules(rules) {
  try {
    if (!import_fs.default.existsSync(DB_DIR)) {
      import_fs.default.mkdirSync(DB_DIR, { recursive: true });
    }
    import_fs.default.writeFileSync(RULES_FILE, JSON.stringify(rules, null, 2), "utf-8");
    return true;
  } catch (err) {
    console.error("Erro ao salvar regras corporativas:", err);
    return false;
  }
}
var cachedDatabase = loadDatabase();
var cachedRules = loadCorporateRules();
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", time: (/* @__PURE__ */ new Date()).toISOString(), dbCount: cachedDatabase.length, rulesCount: cachedRules.length });
});
app.get("/api/software-base", (req, res) => {
  try {
    cachedDatabase = loadDatabase();
    res.json({ success: true, count: cachedDatabase.length, entries: cachedDatabase });
  } catch (err) {
    res.status(500).json({ error: err.message || "Erro ao obter base de softwares" });
  }
});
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
      edition
    } = req.body;
    if (!normalizedName || !classification) {
      return res.status(400).json({ error: "normalizedName e classification s\xE3o obrigat\xF3rios" });
    }
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const currentUser = user || "Administrador SAM";
    const cleanNorm = normalizedName.trim();
    const cleanVendor = (vendor || "Desconhecido").trim();
    cachedDatabase = loadDatabase();
    const existingIndex = cachedDatabase.findIndex(
      (e) => e.normalizedName.toLowerCase() === cleanNorm.toLowerCase()
    );
    let updatedEntry;
    if (existingIndex >= 0) {
      const existing = cachedDatabase[existingIndex];
      const previousClass = existing.classification;
      const historyEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        fromClassification: previousClass,
        toClassification: classification,
        user: currentUser,
        notes: notes || reason || (previousClass !== classification ? `Classifica\xE7\xE3o alterada de "${previousClass}" para "${classification}".` : "Atualiza\xE7\xE3o de registro"),
        source: source || existing.source,
        origin: origin || "MANUAL"
      };
      const updatedHistory = [historyEntry, ...existing.history || []];
      const mergedAliases = Array.from(
        new Set([
          ...existing.aliases || [],
          ...Array.isArray(aliases) ? aliases : [],
          ...rawName ? [rawName] : []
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
        notes: notes !== void 0 ? notes : existing.notes,
        user: currentUser,
        edition: edition || existing.edition,
        status: status || existing.status || "ACTIVE",
        updatedAt: today,
        history: updatedHistory
      };
      cachedDatabase[existingIndex] = updatedEntry;
    } else {
      const historyEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        toClassification: classification,
        user: currentUser,
        notes: notes || reason || `Classifica\xE7\xE3o inicial registrada como "${classification}".`,
        source: source || "Registro manual SAM",
        origin: origin || "MANUAL"
      };
      const initialAliases = Array.from(
        new Set([
          cleanNorm,
          ...Array.isArray(aliases) ? aliases : [],
          ...rawName ? [rawName] : []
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
        source: source || "Administra\xE7\xE3o SAM",
        notes: notes || "",
        user: currentUser,
        edition: edition || void 0,
        createdAt: today,
        updatedAt: today,
        status: status || "ACTIVE",
        history: [historyEntry]
      };
      cachedDatabase = [updatedEntry, ...cachedDatabase];
    }
    saveDatabase(cachedDatabase);
    return res.json({
      success: true,
      entry: updatedEntry,
      totalEntries: cachedDatabase.length,
      entries: cachedDatabase
    });
  } catch (err) {
    console.error("Erro ao classificar software:", err);
    return res.status(500).json({ error: err.message || "Erro ao salvar classifica\xE7\xE3o" });
  }
});
app.post("/api/software-base/batch-classify", (req, res) => {
  try {
    const { items, classification, notes, user, reason, source, origin } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0 || !classification) {
      return res.status(400).json({ error: "Array de items e classification s\xE3o obrigat\xF3rios" });
    }
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const currentUser = user || "Administrador SAM";
    cachedDatabase = loadDatabase();
    const modifiedEntries = [];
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
        const historyEntry = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: today,
          timestamp: nowIso,
          fromClassification: previousClass,
          toClassification: classification,
          user: currentUser,
          notes: itemNotes || `Classifica\xE7\xE3o em lote: de "${previousClass}" para "${classification}".`,
          source: source || existing.source,
          origin: origin || "MANUAL"
        };
        const updated = {
          ...existing,
          classification,
          origin: origin || "MANUAL",
          confidence: "ALTA",
          vendor: cleanVendor !== "Desconhecido" ? cleanVendor : existing.vendor,
          notes: itemNotes || existing.notes,
          reason: reason || existing.reason,
          source: source || existing.source,
          user: currentUser,
          updatedAt: today,
          history: [historyEntry, ...existing.history || []]
        };
        cachedDatabase[existingIndex] = updated;
        modifiedEntries.push(updated);
      } else {
        const historyEntry = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: today,
          timestamp: nowIso,
          toClassification: classification,
          user: currentUser,
          notes: itemNotes || `Classifica\xE7\xE3o em lote cadastrada como "${classification}".`,
          source: source || "Lote SAM",
          origin: origin || "MANUAL"
        };
        const newEntry = {
          id: `db-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          vendor: cleanVendor,
          normalizedName: cleanNorm,
          aliases: [cleanNorm],
          rawNamePattern: cleanNorm,
          category: typeof item === "object" && item.category || "Software Geral",
          softwareType: typeof item === "object" && item.softwareType || "Aplicativo",
          classification,
          origin: origin || "MANUAL",
          confidence: "ALTA",
          reason: reason || "Classifica\xE7\xE3o em lote corporativa.",
          source: source || "Administrador SAM",
          notes: itemNotes,
          user: currentUser,
          createdAt: today,
          updatedAt: today,
          status: "ACTIVE",
          history: [historyEntry]
        };
        cachedDatabase = [newEntry, ...cachedDatabase];
        modifiedEntries.push(newEntry);
      }
    }
    saveDatabase(cachedDatabase);
    return res.json({
      success: true,
      modifiedCount: modifiedEntries.length,
      entries: cachedDatabase
    });
  } catch (err) {
    console.error("Erro na classifica\xE7\xE3o em lote:", err);
    return res.status(500).json({ error: err.message || "Erro ao processar lote" });
  }
});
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
      origin
    } = req.body;
    cachedDatabase = loadDatabase();
    const index = cachedDatabase.findIndex((e) => e.id === id);
    if (index >= 0) {
      const existing = cachedDatabase[index];
      const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
      const currentUser = user || "Administrador SAM";
      const previousClass = existing.classification;
      const historyEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: (/* @__PURE__ */ new Date()).toISOString(),
        fromClassification: previousClass,
        toClassification: classification || previousClass,
        user: currentUser,
        notes: notes || reason || (previousClass !== classification ? `Classifica\xE7\xE3o alterada de "${previousClass}" para "${classification}".` : "Edi\xE7\xE3o de dados cadastrais."),
        source: source || existing.source,
        origin: origin || "MANUAL"
      };
      const updated = {
        ...existing,
        normalizedName: normalizedName ? normalizedName.trim() : existing.normalizedName,
        vendor: vendor ? vendor.trim() : existing.vendor,
        aliases: Array.isArray(aliases) ? aliases : existing.aliases,
        category: category || existing.category,
        softwareType: softwareType || existing.softwareType || "Aplicativo",
        classification: classification || existing.classification,
        confidence: confidence || existing.confidence || "ALTA",
        reason: reason !== void 0 ? reason : existing.reason,
        source: source !== void 0 ? source : existing.source,
        notes: notes !== void 0 ? notes : existing.notes,
        user: currentUser,
        origin: origin || "MANUAL",
        status: status || existing.status || "ACTIVE",
        updatedAt: today,
        history: [historyEntry, ...existing.history || []]
      };
      cachedDatabase[index] = updated;
      saveDatabase(cachedDatabase);
      return res.json({ success: true, entry: updated, entries: cachedDatabase });
    }
    return res.status(404).json({ error: "Registro n\xE3o encontrado" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
app.delete("/api/software-base/:id", (req, res) => {
  try {
    const { id } = req.params;
    cachedDatabase = loadDatabase();
    cachedDatabase = cachedDatabase.filter((e) => e.id !== id);
    saveDatabase(cachedDatabase);
    return res.json({ success: true, entries: cachedDatabase });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
app.post("/api/software-base/reset", (req, res) => {
  try {
    cachedDatabase = [...SEED_DATABASE];
    saveDatabase(cachedDatabase);
    return res.json({ success: true, entries: cachedDatabase });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
app.post("/api/software-base/import", (req, res) => {
  try {
    const { entries, duplicateStrategy = "UPDATE", user = "Importa\xE7\xE3o" } = req.body;
    if (!Array.isArray(entries)) {
      return res.status(400).json({ error: "entries deve ser um array" });
    }
    cachedDatabase = loadDatabase();
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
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
      const source = rawEntry.source || rawEntry.fonte || "Importa\xE7\xE3o CSV/XLSX";
      const origin = rawEntry.origin || "IMPORTACAO";
      const rawAliases = rawEntry.aliases || rawEntry.padroes || [];
      const aliasesList = Array.isArray(rawAliases) ? rawAliases : typeof rawAliases === "string" ? rawAliases.split(",").map((s) => s.trim()).filter(Boolean) : [];
      if (existing) {
        if (duplicateStrategy === "IGNORE") {
          ignoredCount++;
          continue;
        } else if (duplicateStrategy === "UPDATE") {
          const historyEntry = {
            id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            date: today,
            timestamp: nowIso,
            fromClassification: existing.classification,
            toClassification: classification,
            user,
            notes: `Atualizado por importa\xE7\xE3o (${source})`,
            source,
            origin
          };
          const mergedAliases = Array.from(/* @__PURE__ */ new Set([...existing.aliases || [], ...aliasesList, normName]));
          const updated = {
            ...existing,
            vendor: vendor !== "Desconhecido" ? vendor : existing.vendor,
            aliases: mergedAliases,
            softwareType,
            classification,
            confidence,
            reason,
            source,
            origin: "IMPORTACAO",
            updatedAt: today,
            history: [historyEntry, ...existing.history || []]
          };
          dbMap.set(normKey, updated);
          updatedCount++;
        } else {
          ignoredCount++;
        }
      } else {
        const historyEntry = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: today,
          timestamp: nowIso,
          toClassification: classification,
          user,
          notes: `Cadastrado por importa\xE7\xE3o (${source})`,
          source,
          origin
        };
        const newEntry = {
          id: `db-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          vendor,
          normalizedName: normName,
          aliases: Array.from(/* @__PURE__ */ new Set([normName, ...aliasesList])),
          category: rawEntry.category || "Software Geral",
          softwareType,
          classification,
          origin: "IMPORTACAO",
          confidence,
          reason,
          source,
          notes: rawEntry.notes || "",
          user,
          createdAt: today,
          updatedAt: today,
          status: "ACTIVE",
          history: [historyEntry]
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
      entries: cachedDatabase
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});
var cachedLicenses = [];
app.get("/api/licenses", (req, res) => {
  try {
    cachedLicenses = loadLicenses();
    res.json({ success: true, count: cachedLicenses.length, licenses: cachedLicenses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/licenses", (req, res) => {
  try {
    const raw = req.body;
    if (!raw.softwareName || !raw.vendor) {
      return res.status(400).json({ error: "softwareName e vendor s\xE3o obrigat\xF3rios" });
    }
    cachedLicenses = loadLicenses();
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const licenseId = raw.id || `lic-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    const existingIndex = cachedLicenses.findIndex((l) => l.id === licenseId);
    const totalSeats = Number(raw.totalSeats) >= 0 ? Number(raw.totalSeats) : 1;
    const licenseCode = raw.licenseCode || `LIC-${raw.softwareName.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 8)}-${Math.floor(100 + Math.random() * 900)}`;
    let license;
    if (existingIndex >= 0) {
      const existing = cachedLicenses[existingIndex];
      const prevSeats = existing.totalSeats;
      const historyEvents = [...existing.history || []];
      if (prevSeats !== totalSeats) {
        historyEvents.unshift({
          id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: today,
          timestamp: nowIso,
          action: "QUANTITY_CHANGED",
          description: `Quantidade de assentos alterada de ${prevSeats} para ${totalSeats}.`,
          user: raw.user || "Administrador SAM"
        });
      }
      historyEvents.unshift({
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "UPDATED",
        description: `Licen\xE7a atualizada (${raw.edition || raw.softwareName}).`,
        user: raw.user || "Administrador SAM"
      });
      const updatedDocs = Array.isArray(raw.documents) ? raw.documents : existing.documents || [];
      const updatedInvoiceNum = raw.invoiceNumber !== void 0 ? raw.invoiceNumber : existing.invoiceNumber;
      const updatedInvoiceSeries = raw.invoiceSeries !== void 0 ? raw.invoiceSeries : existing.invoiceSeries;
      const updatedInvoiceDate = raw.invoiceDate !== void 0 ? raw.invoiceDate : existing.invoiceDate;
      const updatedSupplier = raw.supplier !== void 0 ? raw.supplier : existing.supplier;
      const updatedPurchaseOrder = raw.purchaseOrder !== void 0 ? raw.purchaseOrder : existing.purchaseOrder;
      license = {
        ...existing,
        licenseCode,
        softwareName: raw.softwareName.trim(),
        vendor: raw.vendor.trim(),
        edition: raw.edition || "",
        versionCoverage: raw.versionCoverage || "Todas as vers\xF5es permitidas pelo contrato",
        licenseType: raw.licenseType || existing.licenseType || "QUANTITY",
        totalSeats,
        invoiceNumber: updatedInvoiceNum,
        invoiceSeries: updatedInvoiceSeries,
        invoiceDate: updatedInvoiceDate,
        supplier: updatedSupplier,
        purchaseOrder: updatedPurchaseOrder,
        contractNumber: raw.contractNumber !== void 0 ? raw.contractNumber : existing.contractNumber || "",
        serialNumber: raw.serialNumber !== void 0 ? raw.serialNumber : existing.serialNumber || "",
        acquisitionDate: raw.acquisitionDate || existing.acquisitionDate || today,
        expirationDate: raw.expirationDate !== void 0 ? raw.expirationDate : existing.expirationDate || null,
        documents: updatedDocs,
        documentStatus: computeDocumentStatus({
          documents: updatedDocs,
          invoiceNumber: updatedInvoiceNum,
          contractNumber: raw.contractNumber !== void 0 ? raw.contractNumber : existing.contractNumber,
          supplier: updatedSupplier
        }),
        assignedComputers: Array.isArray(raw.assignedComputers) ? raw.assignedComputers : existing.assignedComputers,
        individualSeats: Array.isArray(raw.individualSeats) ? raw.individualSeats : existing.individualSeats,
        status: raw.status || (raw.expirationDate && raw.expirationDate < today ? "EXPIRED" : "ACTIVE"),
        notes: raw.notes !== void 0 ? raw.notes : existing.notes,
        cost: raw.cost !== void 0 ? Number(raw.cost) : existing.cost,
        department: raw.department || existing.department,
        user: raw.user || existing.user,
        updatedAt: today,
        history: historyEvents
      };
      cachedLicenses[existingIndex] = license;
    } else {
      const newHistory = {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "CREATED",
        description: `Licen\xE7a corporativa cadastrada com ${totalSeats} assento(s).`,
        user: raw.user || "Administrador SAM"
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
        versionCoverage: raw.versionCoverage || "Todas as vers\xF5es permitidas pelo contrato",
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
          supplier: newSupplier
        }),
        assignedComputers: Array.isArray(raw.assignedComputers) ? raw.assignedComputers : [],
        individualSeats: Array.isArray(raw.individualSeats) ? raw.individualSeats : [],
        status: raw.status || (raw.expirationDate && raw.expirationDate < today ? "EXPIRED" : "ACTIVE"),
        notes: raw.notes || "",
        cost: raw.cost !== void 0 ? Number(raw.cost) : void 0,
        department: raw.department || "Geral",
        user: raw.user || "Administrador SAM",
        createdAt: today,
        updatedAt: today,
        history: [newHistory]
      };
      cachedLicenses.unshift(license);
    }
    saveLicenses(cachedLicenses);
    res.json({ success: true, license, licenses: cachedLicenses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/licenses/:id/documents", (req, res) => {
  try {
    const { id } = req.params;
    const { name, type = "OUTROS", fileSize = 0, mimeType, dataUrl, notes, user = "Administrador SAM" } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Nome do documento \xE9 obrigat\xF3rio" });
    }
    cachedLicenses = loadLicenses();
    const targetIdx = cachedLicenses.findIndex((l) => l.id === id);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Licen\xE7a n\xE3o encontrada" });
    }
    const license = cachedLicenses[targetIdx];
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    if (!Array.isArray(license.documents)) {
      license.documents = [];
    }
    const newDoc = {
      id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: name.trim(),
      type: type || "OUTROS",
      uploadDate: today,
      fileSize: Number(fileSize) || 0,
      mimeType: mimeType || void 0,
      dataUrl: dataUrl || void 0,
      notes: notes || void 0
    };
    license.documents.unshift(newDoc);
    license.documentStatus = computeDocumentStatus(license);
    license.history = [
      {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "DOCUMENT_ADDED",
        description: `Documento "${newDoc.name}" (${newDoc.type}) anexado \xE0 licen\xE7a.`,
        user,
        details: notes
      },
      ...license.history || []
    ];
    license.updatedAt = today;
    cachedLicenses[targetIdx] = license;
    saveLicenses(cachedLicenses);
    res.json({ success: true, license, licenses: cachedLicenses, document: newDoc });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.delete("/api/licenses/:id/documents/:docId", (req, res) => {
  try {
    const { id, docId } = req.params;
    const { user = "Administrador SAM" } = req.body || {};
    cachedLicenses = loadLicenses();
    const targetIdx = cachedLicenses.findIndex((l) => l.id === id);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Licen\xE7a n\xE3o encontrada" });
    }
    const license = cachedLicenses[targetIdx];
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    const docIndex = (license.documents || []).findIndex((d) => d.id === docId);
    if (docIndex === -1) {
      return res.status(404).json({ error: "Documento n\xE3o encontrado" });
    }
    const removedDoc = license.documents[docIndex];
    license.documents.splice(docIndex, 1);
    license.documentStatus = computeDocumentStatus(license);
    license.history = [
      {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "DOCUMENT_REMOVED",
        description: `Documento "${removedDoc.name}" removido da licen\xE7a.`,
        user
      },
      ...license.history || []
    ];
    license.updatedAt = today;
    cachedLicenses[targetIdx] = license;
    saveLicenses(cachedLicenses);
    res.json({ success: true, license, licenses: cachedLicenses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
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
      seatNumber
    } = req.body;
    if (!computerName || typeof computerName !== "string" || !computerName.trim()) {
      return res.status(400).json({ error: "computerName \xE9 obrigat\xF3rio" });
    }
    const cleanComp = computerName.trim();
    cachedLicenses = loadLicenses();
    const targetIdx = cachedLicenses.findIndex((l) => l.id === id);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Licen\xE7a n\xE3o encontrada" });
    }
    const license = cachedLicenses[targetIdx];
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    if (!Array.isArray(license.assignments)) {
      license.assignments = [];
    }
    const existingActiveIdx = license.assignments.findIndex(
      (a) => a.status === "ACTIVE" && a.computerName.toLowerCase() === cleanComp.toLowerCase()
    );
    let assignmentId = `asgn-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
    if (existingActiveIdx >= 0) {
      const existing = license.assignments[existingActiveIdx];
      assignmentId = existing.id;
      existing.assetTag = assetTag !== void 0 ? assetTag : existing.assetTag;
      existing.location = location !== void 0 ? location : existing.location;
      existing.responsibleUser = responsibleUser !== void 0 ? responsibleUser : existing.responsibleUser;
      existing.notes = notes !== void 0 ? notes : existing.notes;
      existing.seatNumber = seatNumber || existing.seatNumber;
    } else {
      const newAssignment = {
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
        seatNumber: seatNumber || void 0
      };
      license.assignments.push(newAssignment);
    }
    const activeCompNames = Array.from(
      new Set(
        license.assignments.filter((a) => a.status === "ACTIVE").map((a) => a.computerName)
      )
    );
    license.assignedComputers = activeCompNames;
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
    const descParts = [`Computador "${cleanComp}" vinculado \xE0 licen\xE7a ${license.licenseCode}.`];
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
        assetTag: assetTag || void 0,
        location: location || void 0,
        responsibleUser: responsibleUser || void 0,
        details: notes
      },
      ...license.history || []
    ];
    license.updatedAt = today;
    cachedLicenses[targetIdx] = license;
    saveLicenses(cachedLicenses);
    res.json({ success: true, license, licenses: cachedLicenses, assignmentId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.put("/api/licenses/:id/assignments/:assignmentId", (req, res) => {
  try {
    const { id, assignmentId } = req.params;
    const { assetTag, location, responsibleUser, notes, user = "Administrador SAM" } = req.body;
    cachedLicenses = loadLicenses();
    const targetIdx = cachedLicenses.findIndex((l) => l.id === id);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Licen\xE7a n\xE3o encontrada" });
    }
    const license = cachedLicenses[targetIdx];
    if (!Array.isArray(license.assignments)) {
      license.assignments = [];
    }
    const asgnIdx = license.assignments.findIndex((a) => a.id === assignmentId);
    if (asgnIdx === -1) {
      return res.status(404).json({ error: "V\xEDnculo n\xE3o encontrado" });
    }
    const asgn = license.assignments[asgnIdx];
    if (assetTag !== void 0) asgn.assetTag = assetTag;
    if (location !== void 0) asgn.location = location;
    if (responsibleUser !== void 0) asgn.responsibleUser = responsibleUser;
    if (notes !== void 0) asgn.notes = notes;
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    license.history = [
      {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "UPDATED",
        description: `Dados patrimoniais do v\xEDnculo (${asgn.computerName}) atualizados. Plaqueta: ${asgn.assetTag || "N/A"}, Local: ${asgn.location || "N/A"}, Resp: ${asgn.responsibleUser || "N/A"}.`,
        user,
        computerName: asgn.computerName,
        assetTag: asgn.assetTag,
        location: asgn.location,
        responsibleUser: asgn.responsibleUser,
        details: notes
      },
      ...license.history || []
    ];
    license.updatedAt = today;
    cachedLicenses[targetIdx] = license;
    saveLicenses(cachedLicenses);
    res.json({ success: true, license, licenses: cachedLicenses, assignment: asgn });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/licenses/:id/unbind", (req, res) => {
  try {
    const { id } = req.params;
    const { computerName, user = "Administrador SAM", reason = "Desvincula\xE7\xE3o manual pelo gestor" } = req.body;
    if (!computerName || typeof computerName !== "string" || !computerName.trim()) {
      return res.status(400).json({ error: "computerName \xE9 obrigat\xF3rio" });
    }
    const cleanComp = computerName.trim();
    cachedLicenses = loadLicenses();
    const targetIdx = cachedLicenses.findIndex((l) => l.id === id);
    if (targetIdx === -1) {
      return res.status(404).json({ error: "Licen\xE7a n\xE3o encontrada" });
    }
    const license = cachedLicenses[targetIdx];
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    let unassignedTag;
    let unassignedLoc;
    let unassignedResp;
    if (Array.isArray(license.assignments)) {
      for (const asgn of license.assignments) {
        if (asgn.status === "ACTIVE" && asgn.computerName.toLowerCase() === cleanComp.toLowerCase()) {
          asgn.status = "INACTIVE";
          asgn.unassignedAt = nowIso;
          asgn.unassignReason = reason;
          unassignedTag = asgn.assetTag;
          unassignedLoc = asgn.location;
          unassignedResp = asgn.responsibleUser;
        }
      }
    }
    license.assignedComputers = (license.assignedComputers || []).filter(
      (c) => c.toLowerCase() !== cleanComp.toLowerCase()
    );
    if (Array.isArray(license.individualSeats)) {
      for (const seat of license.individualSeats) {
        if (seat.assignedComputer?.toLowerCase() === cleanComp.toLowerCase()) {
          seat.assignedComputer = void 0;
          seat.assignedAt = void 0;
        }
      }
    }
    license.history = [
      {
        id: `hist-lic-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        action: "UNBIND_COMPUTER",
        description: `Computador "${cleanComp}" desvinculado da licen\xE7a ${license.licenseCode}. Motivo: ${reason}.`,
        user,
        computerName: cleanComp,
        assetTag: unassignedTag,
        location: unassignedLoc,
        responsibleUser: unassignedResp,
        details: reason
      },
      ...license.history || []
    ];
    license.updatedAt = today;
    cachedLicenses[targetIdx] = license;
    saveLicenses(cachedLicenses);
    res.json({ success: true, license, licenses: cachedLicenses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.delete("/api/licenses/:id", (req, res) => {
  try {
    const { id } = req.params;
    cachedLicenses = loadLicenses().filter((l) => l.id !== id);
    saveLicenses(cachedLicenses);
    res.json({ success: true, count: cachedLicenses.length, licenses: cachedLicenses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/licenses/reset-default", (req, res) => {
  try {
    cachedLicenses = [...SEED_LICENSES];
    saveLicenses(cachedLicenses);
    res.json({ success: true, count: cachedLicenses.length, licenses: cachedLicenses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.get("/api/corporate-rules", (req, res) => {
  try {
    cachedRules = loadCorporateRules();
    res.json({ success: true, count: cachedRules.length, rules: cachedRules });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/corporate-rules", (req, res) => {
  try {
    const { vendorPattern, classification, reason, source, softwareType, isActive = true, user = "Administrador SAM" } = req.body;
    if (!vendorPattern || !classification) {
      return res.status(400).json({ error: "vendorPattern e classification s\xE3o obrigat\xF3rios" });
    }
    cachedRules = loadCorporateRules();
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const existingIndex = cachedRules.findIndex(
      (r) => r.vendorPattern.toLowerCase() === vendorPattern.trim().toLowerCase()
    );
    let updatedRule;
    if (existingIndex >= 0) {
      updatedRule = {
        ...cachedRules[existingIndex],
        classification,
        reason: reason || cachedRules[existingIndex].reason,
        source: source || cachedRules[existingIndex].source,
        softwareType: softwareType || cachedRules[existingIndex].softwareType,
        isActive: isActive !== void 0 ? isActive : cachedRules[existingIndex].isActive,
        user,
        updatedAt: today
      };
      cachedRules[existingIndex] = updatedRule;
    } else {
      updatedRule = {
        id: `rule-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        vendorPattern: vendorPattern.trim(),
        classification,
        softwareType: softwareType || "Aplicativo",
        reason: reason || `Regra corporativa para ${vendorPattern}.`,
        source: source || "Pol\xEDtica de TI",
        isActive,
        user,
        createdAt: today,
        updatedAt: today
      };
      cachedRules.push(updatedRule);
    }
    saveCorporateRules(cachedRules);
    res.json({ success: true, rule: updatedRule, rules: cachedRules });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.delete("/api/corporate-rules/:id", (req, res) => {
  try {
    const { id } = req.params;
    cachedRules = loadCorporateRules().filter((r) => r.id !== id);
    saveCorporateRules(cachedRules);
    res.json({ success: true, rules: cachedRules });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
app.post("/api/analyze-software-ai", async (req, res) => {
  try {
    const { softwareList } = req.body;
    if (!softwareList || !Array.isArray(softwareList) || softwareList.length === 0) {
      return res.status(400).json({ error: "softwareList array is required" });
    }
    const gemini = getGeminiClient();
    if (!gemini) {
      return res.status(503).json({
        error: "Servi\xE7o de IA n\xE3o configurado ou chave GEMINI_API_KEY ausente."
      });
    }
    const itemsToProcess = softwareList.slice(0, 25);
    const prompt = `Voc\xEA \xE9 um auditor s\xEAnior de conformidade e licenciamento de software corporativo (IT Asset Management - SAM).
Analise a seguinte lista de softwares instalados coletados de computadores empresariais via OCS Inventory.

Regras de classifica\xE7\xE3o estritas (utilize APENAS uma destas 4 op\xE7\xF5es):
1. "MICROSOFT": Se o software for da Microsoft (Windows, Office, Teams, .NET, Visual Studio, Edge, SQL Server, etc.).
2. "SOFTWARE_GRATUITO": Softwares 100% livres/open source ou freeware sem restri\xE7\xE3o comercial para empresas (VLC, 7-Zip, Notepad++, Firefox, GIMP, LibreOffice, OBS Studio, etc.).
3. "LICENCA_EMPRESA": Software comercial amplamente disponibilizado pela empresa ou padronizado.
4. "VERIFICAR_LICENCA": Softwares pagos para empresas (AutoCAD, Photoshop, Acrobat Pro, CorelDRAW, SolidWorks, SketchUp Pro, JetBrains), freemium/shareware empresarial (TeamViewer, AnyDesk, WinRAR corporativo, Docker Desktop, Oracle Java JDK, CCleaner empresarial, Postman) ou softwares desconhecidos/amb\xEDguos que exigem verifica\xE7\xE3o de licen\xE7a v\xE1lida pela empresa.

NUNCA use termos acusat\xF3rios como "pirata" ou "ilegal". Seja conservador, t\xE9cnico e profissional.

Lista para analisar:
${JSON.stringify(itemsToProcess, null, 2)}

Retorne um array JSON com os resultados detalhados para cada item.`;
    const response = await gemini.models.generateContent({
      model: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: import_genai.Type.ARRAY,
          items: {
            type: import_genai.Type.OBJECT,
            properties: {
              rawName: { type: import_genai.Type.STRING, description: "Nome original enviado" },
              normalizedName: { type: import_genai.Type.STRING, description: "Nome limpo e padronizado do software" },
              vendor: { type: import_genai.Type.STRING, description: "Fabricante do software" },
              category: { type: import_genai.Type.STRING, description: "Categoria (Ex: CAD, Design, Utilit\xE1rio, Dev, Navegador, etc.)" },
              classification: {
                type: import_genai.Type.STRING,
                description: "Uma destas: MICROSOFT, SOFTWARE_GRATUITO, LICENCA_EMPRESA, VERIFICAR_LICENCA"
              },
              confidence: {
                type: import_genai.Type.STRING,
                description: "Alta, M\xE9dia ou Baixa"
              },
              reason: { type: import_genai.Type.STRING, description: "Motivo claro da classifica\xE7\xE3o" },
              observation: { type: import_genai.Type.STRING, description: "Observa\xE7\xF5es sobre o modelo de licenciamento empresarial" },
              suggestedAction: {
                type: import_genai.Type.STRING,
                description: "Uma destas: Nenhuma a\xE7\xE3o necess\xE1ria, Verificar licen\xE7a, Solicitar comprova\xE7\xE3o de licen\xE7a, Solicitar autoriza\xE7\xE3o ao gestor, Avaliar desinstala\xE7\xE3o, Verificar manualmente"
              },
              sourceRef: { type: import_genai.Type.STRING, description: "Refer\xEAncia ou documenta\xE7\xE3o do fabricante/licen\xE7a" }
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
              "suggestedAction"
            ]
          }
        }
      }
    });
    const parsed = JSON.parse(response.text || "[]");
    return res.json({ results: parsed });
  } catch (error) {
    console.error("Erro ao analisar com Gemini:", error);
    return res.status(500).json({ error: error?.message || "Falha ao processar an\xE1lise com IA." });
  }
});
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  const host = process.env.HOST || "127.0.0.1";
  app.listen(PORT, host, () => {
    console.log(`Server listening on http://${host}:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
