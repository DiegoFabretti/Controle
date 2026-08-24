import {
  SoftwareDatabaseEntry,
  ExactClassification,
  ClassificationHistoryEntry,
  SoftwareType,
  ConfidenceLevel,
  KnowledgeBaseOrigin,
  CorporateRule,
  SoftwareLicense,
  SoftwareLicenseSummary,
  GlobalLicenseStats,
  DetectedComputerAssignment,
  LicenseStatus,
  SoftwareItem,
} from '../types';

const LOCAL_STORAGE_DB_CACHE_KEY = 'ocs_sam_software_database_cache_v3';
const LOCAL_STORAGE_RULES_KEY = 'ocs_sam_corporate_rules_cache_v3';
const LOCAL_STORAGE_LICENSES_KEY = 'ocs_sam_licenses_cache_v3';

export const INITIAL_DEFAULT_ENTRIES: SoftwareDatabaseEntry[] = [];

/**
 * Reads local cached database
 */
export function getLocalCachedDatabase(): SoftwareDatabaseEntry[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_DB_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Erro ao ler cache local de softwares:', err);
  }
  return [];
}

/**
 * Saves to local cache
 */
export function setLocalCachedDatabase(entries: SoftwareDatabaseEntry[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_DB_CACHE_KEY, JSON.stringify(entries));
  } catch (err) {
    console.warn('Erro ao salvar cache local:', err);
  }
}

/**
 * Reads local corporate rules
 */
export function getLocalCorporateRules(): CorporateRule[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_RULES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Erro ao ler cache de regras corporativas:', err);
  }
  return [];
}

export function setLocalCorporateRules(rules: CorporateRule[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_RULES_KEY, JSON.stringify(rules));
  } catch (err) {
    console.warn('Erro ao salvar cache de regras corporativas:', err);
  }
}

/**
 * Fetches software database from server API, falls back to local cache
 */
export async function fetchSoftwareDatabase(): Promise<SoftwareDatabaseEntry[]> {
  try {
    const res = await fetch('/api/software-base');
    if (res.ok) {
      const data = await res.json();
      if (data.entries && Array.isArray(data.entries)) {
        setLocalCachedDatabase(data.entries);
        return data.entries;
      }
    }
  } catch (err) {
    console.warn('Servidor offline ou inacessível, usando cache local da base de softwares:', err);
  }
  return getLocalCachedDatabase();
}

/**
 * Fetches corporate rules from server API
 */
export async function fetchCorporateRules(): Promise<CorporateRule[]> {
  try {
    const res = await fetch('/api/corporate-rules');
    if (res.ok) {
      const data = await res.json();
      if (data.rules && Array.isArray(data.rules)) {
        setLocalCorporateRules(data.rules);
        return data.rules;
      }
    }
  } catch (err) {
    console.warn('Servidor offline para regras corporativas, usando cache local:', err);
  }
  return getLocalCorporateRules();
}

/**
 * Saves corporate rule
 */
export async function saveCorporateRule(rule: Partial<CorporateRule>): Promise<CorporateRule[]> {
  const localList = getLocalCorporateRules();
  const today = new Date().toISOString().split('T')[0];

  const vendorPattern = rule.vendorPattern?.trim() || '';
  const existingIdx = localList.findIndex(
    (r) => r.vendorPattern.toLowerCase() === vendorPattern.toLowerCase()
  );

  let updatedList: CorporateRule[];
  if (existingIdx >= 0) {
    const updated = {
      ...localList[existingIdx],
      ...rule,
      updatedAt: today,
    } as CorporateRule;
    updatedList = [...localList];
    updatedList[existingIdx] = updated;
  } else {
    const newRule: CorporateRule = {
      id: rule.id || `rule-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      vendorPattern,
      classification: rule.classification || 'LICENCA_EMPRESA',
      softwareType: rule.softwareType || 'Aplicativo',
      reason: rule.reason || `Regra corporativa para ${vendorPattern}`,
      source: rule.source || 'Política SAM',
      isActive: rule.isActive !== undefined ? rule.isActive : true,
      user: rule.user || 'Administrador SAM',
      createdAt: today,
      updatedAt: today,
    };
    updatedList = [newRule, ...localList];
  }

  setLocalCorporateRules(updatedList);

  try {
    const res = await fetch('/api/corporate-rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(rule),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.rules) {
        setLocalCorporateRules(data.rules);
        return data.rules;
      }
    }
  } catch (err) {
    console.warn('Erro ao sincronizar regra corporativa com servidor:', err);
  }

  return updatedList;
}

export async function deleteCorporateRule(id: string): Promise<CorporateRule[]> {
  const localList = getLocalCorporateRules().filter((r) => r.id !== id);
  setLocalCorporateRules(localList);

  try {
    const res = await fetch(`/api/corporate-rules/${id}`, { method: 'DELETE' });
    if (res.ok) {
      const data = await res.json();
      if (data.rules) {
        setLocalCorporateRules(data.rules);
        return data.rules;
      }
    }
  } catch (err) {
    console.warn('Erro ao deletar regra corporativa no servidor:', err);
  }

  return localList;
}

/**
 * Classifies a software manually and persists permanently to database & history
 */
export async function saveSoftwareClassification(params: {
  normalizedName: string;
  rawName?: string;
  aliases?: string[];
  vendor?: string;
  category?: string;
  softwareType?: SoftwareType;
  classification: ExactClassification;
  confidence?: ConfidenceLevel;
  reason?: string;
  source?: string;
  origin?: KnowledgeBaseOrigin;
  status?: 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';
  notes?: string;
  user?: string;
  edition?: string;
}): Promise<SoftwareDatabaseEntry[]> {
  const localList = getLocalCachedDatabase();
  const today = new Date().toISOString().split('T')[0];
  const nowIso = new Date().toISOString();
  const currentUser = params.user || 'Administrador SAM';

  const cleanNorm = params.normalizedName.trim();
  const cleanVendor = (params.vendor || 'Desconhecido').trim();

  // Optimistically update local cache
  const existingIdx = localList.findIndex(
    (e) => e.normalizedName.toLowerCase() === cleanNorm.toLowerCase()
  );

  let updatedList: SoftwareDatabaseEntry[];
  if (existingIdx >= 0) {
    const existing = localList[existingIdx];
    const prevClass = existing.classification;
    const historyEntry: ClassificationHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      date: today,
      timestamp: nowIso,
      fromClassification: prevClass,
      toClassification: params.classification,
      user: currentUser,
      notes: params.notes || params.reason || (prevClass !== params.classification ? `Classificação alterada de "${prevClass}" para "${params.classification}".` : 'Atualização de dados cadastrais.'),
      source: params.source || existing.source,
      origin: params.origin || 'MANUAL',
    };

    const mergedAliases = Array.from(
      new Set([
        ...(existing.aliases || []),
        ...(params.aliases || []),
        ...(params.rawName ? [params.rawName] : []),
        cleanNorm,
      ].filter(Boolean))
    );

    const updatedEntry: SoftwareDatabaseEntry = {
      ...existing,
      normalizedName: cleanNorm,
      vendor: cleanVendor !== 'Desconhecido' ? cleanVendor : existing.vendor,
      aliases: mergedAliases,
      category: params.category || existing.category || 'Software Geral',
      softwareType: params.softwareType || existing.softwareType || 'Aplicativo',
      classification: params.classification,
      origin: params.origin || 'MANUAL',
      confidence: params.confidence || 'ALTA',
      reason: params.reason || existing.reason,
      source: params.source || existing.source,
      notes: params.notes !== undefined ? params.notes : existing.notes,
      user: currentUser,
      edition: params.edition || existing.edition,
      status: params.status || existing.status || 'ACTIVE',
      updatedAt: today,
      history: [historyEntry, ...(existing.history || [])],
    };

    updatedList = [...localList];
    updatedList[existingIdx] = updatedEntry;
  } else {
    const historyEntry: ClassificationHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      date: today,
      timestamp: nowIso,
      toClassification: params.classification,
      user: currentUser,
      notes: params.notes || params.reason || `Classificação inicial registrada como "${params.classification}".`,
      source: params.source || 'Registro manual SAM',
      origin: params.origin || 'MANUAL',
    };

    const initialAliases = Array.from(
      new Set([
        cleanNorm,
        ...(params.aliases || []),
        ...(params.rawName ? [params.rawName] : []),
      ].filter(Boolean))
    );

    const newEntry: SoftwareDatabaseEntry = {
      id: `db-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      vendor: cleanVendor,
      normalizedName: cleanNorm,
      aliases: initialAliases,
      rawNamePattern: params.rawName || cleanNorm,
      category: params.category || 'Software Geral',
      softwareType: params.softwareType || 'Aplicativo',
      classification: params.classification,
      origin: params.origin || 'MANUAL',
      confidence: params.confidence || 'ALTA',
      reason: params.reason || 'Classificado na Base de Conhecimento.',
      source: params.source || 'Administração SAM',
      notes: params.notes || '',
      user: currentUser,
      edition: params.edition,
      createdAt: today,
      updatedAt: today,
      status: params.status || 'ACTIVE',
      history: [historyEntry],
    };

    updatedList = [newEntry, ...localList];
  }

  setLocalCachedDatabase(updatedList);

  // Sync with server API in background
  try {
    const res = await fetch('/api/software-base/classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...params,
        user: currentUser,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.entries) {
        setLocalCachedDatabase(data.entries);
        return data.entries;
      }
    }
  } catch (err) {
    console.warn('Erro ao sincronizar com servidor, salvo localmente:', err);
  }

  return updatedList;
}

/**
 * Classifies multiple software items in batch and persists permanently
 */
export async function batchSaveSoftwareClassifications(params: {
  items: Array<{
    normalizedName: string;
    vendor?: string;
    category?: string;
    rawName?: string;
    softwareType?: SoftwareType;
    reason?: string;
    source?: string;
  }>;
  classification: ExactClassification;
  notes?: string;
  reason?: string;
  source?: string;
  origin?: KnowledgeBaseOrigin;
  user?: string;
}): Promise<SoftwareDatabaseEntry[]> {
  const localList = getLocalCachedDatabase();
  const today = new Date().toISOString().split('T')[0];
  const nowIso = new Date().toISOString();
  const currentUser = params.user || 'Administrador SAM';

  let currentList = [...localList];

  for (const item of params.items) {
    const cleanNorm = item.normalizedName.trim();
    if (!cleanNorm) continue;

    const cleanVendor = (item.vendor || 'Desconhecido').trim();
    const existingIdx = currentList.findIndex(
      (e) => e.normalizedName.toLowerCase() === cleanNorm.toLowerCase()
    );

    if (existingIdx >= 0) {
      const existing = currentList[existingIdx];
      const prevClass = existing.classification;
      const historyEntry: ClassificationHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        fromClassification: prevClass,
        toClassification: params.classification,
        user: currentUser,
        notes: params.notes || params.reason || `Lote: Alterado de "${prevClass}" para "${params.classification}".`,
        source: params.source || item.source || existing.source,
        origin: params.origin || 'MANUAL',
      };

      currentList[existingIdx] = {
        ...existing,
        classification: params.classification,
        origin: params.origin || 'MANUAL',
        confidence: 'ALTA',
        vendor: cleanVendor !== 'Desconhecido' ? cleanVendor : existing.vendor,
        notes: params.notes || existing.notes,
        reason: params.reason || item.reason || existing.reason,
        source: params.source || item.source || existing.source,
        user: currentUser,
        updatedAt: today,
        history: [historyEntry, ...(existing.history || [])],
      };
    } else {
      const historyEntry: ClassificationHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        toClassification: params.classification,
        user: currentUser,
        notes: params.notes || params.reason || `Lote: Cadastrado como "${params.classification}".`,
        source: params.source || item.source || 'Lote SAM',
        origin: params.origin || 'MANUAL',
      };

      const newEntry: SoftwareDatabaseEntry = {
        id: `db-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        vendor: cleanVendor,
        normalizedName: cleanNorm,
        aliases: [cleanNorm],
        rawNamePattern: item.rawName || cleanNorm,
        category: item.category || 'Software Geral',
        softwareType: item.softwareType || 'Aplicativo',
        classification: params.classification,
        origin: params.origin || 'MANUAL',
        confidence: 'ALTA',
        reason: params.reason || item.reason || 'Classificação em lote corporativa.',
        source: params.source || item.source || 'Administrador SAM',
        notes: params.notes || '',
        user: currentUser,
        createdAt: today,
        updatedAt: today,
        status: 'ACTIVE',
        history: [historyEntry],
      };

      currentList = [newEntry, ...currentList];
    }
  }

  setLocalCachedDatabase(currentList);

  try {
    const res = await fetch('/api/software-base/batch-classify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: params.items,
        classification: params.classification,
        notes: params.notes,
        reason: params.reason,
        source: params.source,
        origin: params.origin,
        user: currentUser,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.entries) {
        setLocalCachedDatabase(data.entries);
        return data.entries;
      }
    }
  } catch (err) {
    console.warn('Erro ao sincronizar lote com servidor, mantido no cache local:', err);
  }

  return currentList;
}

/**
 * Updates a database entry by ID
 */
export async function updateDatabaseEntry(
  id: string,
  updatedData: Partial<SoftwareDatabaseEntry>,
  user = 'Administrador SAM'
): Promise<SoftwareDatabaseEntry[]> {
  const localList = getLocalCachedDatabase();
  const index = localList.findIndex((e) => e.id === id);
  if (index >= 0) {
    const existing = localList[index];
    const today = new Date().toISOString().split('T')[0];

    const historyEntry: ClassificationHistoryEntry = {
      id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      date: today,
      timestamp: new Date().toISOString(),
      fromClassification: existing.classification,
      toClassification: updatedData.classification || existing.classification,
      user,
      notes: updatedData.notes || updatedData.reason || (existing.classification !== updatedData.classification ? `Classificação alterada de "${existing.classification}" para "${updatedData.classification}".` : 'Edição manual na Base de Conhecimento.'),
      source: updatedData.source || existing.source,
      origin: updatedData.origin || 'MANUAL',
    };

    localList[index] = {
      ...existing,
      ...updatedData,
      origin: updatedData.origin || 'MANUAL',
      updatedAt: today,
      history: [historyEntry, ...(existing.history || [])],
    };
    setLocalCachedDatabase(localList);
  }

  try {
    const res = await fetch(`/api/software-base/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...updatedData, user }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.entries) {
        setLocalCachedDatabase(data.entries);
        return data.entries;
      }
    }
  } catch (err) {
    console.warn('Erro ao atualizar no servidor:', err);
  }

  return localList;
}

/**
 * Deletes a database entry by ID
 */
export async function deleteDatabaseEntry(id: string): Promise<SoftwareDatabaseEntry[]> {
  const localList = getLocalCachedDatabase().filter((e) => e.id !== id);
  setLocalCachedDatabase(localList);

  try {
    const res = await fetch(`/api/software-base/${id}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const data = await res.json();
      if (data.entries) {
        setLocalCachedDatabase(data.entries);
        return data.entries;
      }
    }
  } catch (err) {
    console.warn('Erro ao deletar no servidor:', err);
  }

  return localList;
}

/**
 * Imports entries with duplicate resolution strategy
 */
export async function importDatabaseEntries(
  entries: any[],
  duplicateStrategy: 'IGNORE' | 'UPDATE' | 'KEEP' = 'UPDATE',
  user = 'Importação'
): Promise<{ added: number; updated: number; ignored: number; list: SoftwareDatabaseEntry[] }> {
  try {
    const res = await fetch('/api/software-base/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entries, duplicateStrategy, user }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.entries) {
        setLocalCachedDatabase(data.entries);
        return {
          added: data.addedCount || 0,
          updated: data.updatedCount || 0,
          ignored: data.ignoredCount || 0,
          list: data.entries,
        };
      }
    }
  } catch (err) {
    console.warn('Erro ao importar via API, processando localmente:', err);
  }

  // Fallback local import processing
  const localList = getLocalCachedDatabase();
  const dbMap = new Map(localList.map((e) => [e.normalizedName.toLowerCase().trim(), e]));
  const today = new Date().toISOString().split('T')[0];
  const nowIso = new Date().toISOString();
  let added = 0;
  let updated = 0;
  let ignored = 0;

  for (const raw of entries) {
    const normName = (raw.normalizedName || raw.software_normalizado || raw.software || raw.nome || '').trim();
    if (!normName) continue;
    const normKey = normName.toLowerCase();
    const existing = dbMap.get(normKey);

    const vendor = (raw.vendor || raw.fabricante || (existing ? existing.vendor : 'Desconhecido')).trim();
    const classification = raw.classification || raw.classificacao_sugerida || raw.classificacao || 'VERIFICAR_LICENCA';
    const softwareType = raw.softwareType || raw.tipo_software || raw.tipo || 'Aplicativo';
    const confidence = (raw.confidence || raw.confianca || 'ALTA').toUpperCase();
    const reason = raw.reason || raw.motivo || 'Importado via arquivo';
    const source = raw.source || raw.fonte || 'Importação CSV/XLSX';

    if (existing) {
      if (duplicateStrategy === 'IGNORE' || duplicateStrategy === 'KEEP') {
        ignored++;
      } else {
        const historyEntry: ClassificationHistoryEntry = {
          id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: today,
          timestamp: nowIso,
          fromClassification: existing.classification,
          toClassification: classification,
          user,
          notes: `Atualizado por importação (${source})`,
          source,
          origin: 'IMPORTACAO',
        };

        const updatedEntry: SoftwareDatabaseEntry = {
          ...existing,
          vendor: vendor !== 'Desconhecido' ? vendor : existing.vendor,
          softwareType,
          classification,
          confidence: confidence as any,
          reason,
          source,
          origin: 'IMPORTACAO',
          updatedAt: today,
          history: [historyEntry, ...(existing.history || [])],
        };
        dbMap.set(normKey, updatedEntry);
        updated++;
      }
    } else {
      const historyEntry: ClassificationHistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: today,
        timestamp: nowIso,
        toClassification: classification,
        user,
        notes: `Cadastrado por importação (${source})`,
        source,
        origin: 'IMPORTACAO',
      };

      const newEntry: SoftwareDatabaseEntry = {
        id: `db-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        vendor,
        normalizedName: normName,
        aliases: [normName],
        category: raw.category || 'Software Geral',
        softwareType,
        classification,
        origin: 'IMPORTACAO',
        confidence: confidence as any,
        reason,
        source,
        notes: raw.notes || '',
        user,
        createdAt: today,
        updatedAt: today,
        status: 'ACTIVE',
        history: [historyEntry],
      };
      dbMap.set(normKey, newEntry);
      added++;
    }
  }

  const resultList = Array.from(dbMap.values());
  setLocalCachedDatabase(resultList);
  return { added, updated, ignored, list: resultList };
}

/**
 * Resets database to default
 */
export async function resetDatabaseToDefault(): Promise<SoftwareDatabaseEntry[]> {
  setLocalCachedDatabase(INITIAL_DEFAULT_ENTRIES);
  try {
    const res = await fetch('/api/software-base/reset', { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      if (data.entries) {
        setLocalCachedDatabase(data.entries);
        return data.entries;
      }
    }
  } catch (err) {
    console.warn('Erro ao resetar no servidor:', err);
  }
  return INITIAL_DEFAULT_ENTRIES;
}

export const databaseService = {
  getAll: getLocalCachedDatabase,
  getCorporateRules: getLocalCorporateRules,
  initDatabase: fetchSoftwareDatabase,
  fetchDatabase: fetchSoftwareDatabase,
  fetchCorporateRules,
  saveCorporateRule,
  deleteCorporateRule,
  saveClassification: (
    normalizedName: string,
    classification: ExactClassification,
    notes?: string,
    user?: string,
    vendor?: string,
    category?: string,
    rawName?: string,
    edition?: string,
    softwareType?: SoftwareType,
    confidence?: ConfidenceLevel,
    reason?: string,
    source?: string,
    origin?: KnowledgeBaseOrigin
  ) =>
    saveSoftwareClassification({
      normalizedName,
      classification,
      notes,
      user,
      vendor,
      category,
      rawName,
      edition,
      softwareType,
      confidence,
      reason,
      source,
      origin,
    }),
  batchClassify: (
    items: Array<{
      normalizedName: string;
      vendor?: string;
      category?: string;
      rawNamePattern?: string;
      softwareType?: SoftwareType;
      notes?: string;
      user?: string;
      reason?: string;
      source?: string;
    }>,
    classification?: ExactClassification
  ) => {
    return batchSaveSoftwareClassifications({
      items: items.map((i) => ({
        normalizedName: i.normalizedName,
        vendor: i.vendor,
        category: i.category,
        rawName: i.rawNamePattern,
        softwareType: i.softwareType,
        reason: i.reason,
        source: i.source,
      })),
      classification: classification || 'VERIFICAR_LICENCA',
      notes: items[0]?.notes,
      reason: items[0]?.reason,
      source: items[0]?.source,
      user: items[0]?.user,
    });
  },
  saveEntry: async (entry: Partial<SoftwareDatabaseEntry>) => {
    if (entry.id) {
      return updateDatabaseEntry(entry.id, entry, entry.user);
    }
    return saveSoftwareClassification({
      normalizedName: entry.normalizedName!,
      classification: entry.classification || 'VERIFICAR_LICENCA',
      vendor: entry.vendor,
      category: entry.category,
      rawName: entry.rawNamePattern,
      notes: entry.notes,
      user: entry.user,
      edition: entry.edition,
      softwareType: entry.softwareType,
      confidence: entry.confidence,
      reason: entry.reason,
      source: entry.source,
      origin: entry.origin,
      status: entry.status,
    });
  },
  deleteEntry: deleteDatabaseEntry,
  resetToDefault: resetDatabaseToDefault,
  importEntries: importDatabaseEntries,
  // Licenses API
  fetchLicenses,
  getLicenses: getLocalCachedLicenses,
  saveLicense: saveSoftwareLicense,
  deleteLicense: deleteSoftwareLicense,
  addDocument: addLicenseDocument,
  addLicenseDocument,
  deleteDocument: deleteLicenseDocument,
  deleteLicenseDocument,
  computeDocumentStatus,
  bindComputerToLicense,
  unbindComputerFromLicense,
  updateLicenseAssignment,
  updateAssignment: updateLicenseAssignment,
  resetLicensesToDefault,
  resetDefaultLicenses: resetLicensesToDefault,
  calculateLicenseReconciliation,
};

export function computeDocumentStatus(license: Partial<SoftwareLicense>): import('../types').LicenseDocumentStatus {
  const docs = Array.isArray(license.documents) ? license.documents : [];
  const hasDocs = docs.length > 0;
  const hasInvoice = !!(license.invoiceNumber && license.invoiceNumber.trim());
  const hasContract = !!(license.contractNumber && license.contractNumber.trim());

  if (hasDocs && (hasInvoice || hasContract || docs.some((d) => d.type === 'NOTA_FISCAL' || d.type === 'CONTRATO'))) {
    return 'OK';
  }
  if (hasDocs || hasInvoice || hasContract || (license.supplier && license.supplier.trim())) {
    return 'PENDENTE';
  }
  return 'SEM_DOCUMENTACAO';
}

export async function addLicenseDocument(
  licenseId: string,
  doc: {
    name: string;
    type?: import('../types').LicenseDocumentType;
    fileSize?: number;
    mimeType?: string;
    dataUrl?: string;
    notes?: string;
    user?: string;
  }
): Promise<SoftwareLicense[]> {
  try {
    const res = await fetch(`/api/licenses/${licenseId}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(doc),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.licenses)) {
        setLocalCachedLicenses(data.licenses);
        return data.licenses;
      }
    }
  } catch (err) {
    console.warn('Erro ao anexar documento no servidor:', err);
  }

  // Fallback local
  const list = getLocalCachedLicenses();
  const idx = list.findIndex((l) => l.id === licenseId);
  if (idx >= 0) {
    const lic = list[idx];
    if (!Array.isArray(lic.documents)) lic.documents = [];
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const newDoc: import('../types').LicenseDocument = {
      id: `doc-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: doc.name.trim(),
      type: doc.type || 'OUTROS',
      uploadDate: today,
      fileSize: doc.fileSize || 0,
      mimeType: doc.mimeType,
      dataUrl: doc.dataUrl,
      notes: doc.notes,
    };
    lic.documents.unshift(newDoc);
    lic.documentStatus = computeDocumentStatus(lic);
    lic.history = [
      {
        id: `hist-lic-${Date.now()}`,
        date: today,
        timestamp: nowIso,
        action: 'DOCUMENT_ADDED',
        description: `Documento "${newDoc.name}" (${newDoc.type}) anexado.`,
        user: doc.user || 'Administrador SAM',
      },
      ...(lic.history || []),
    ];
    lic.updatedAt = today;
    setLocalCachedLicenses(list);
  }
  return list;
}

export async function deleteLicenseDocument(
  licenseId: string,
  docId: string,
  user: string = 'Administrador SAM'
): Promise<SoftwareLicense[]> {
  try {
    const res = await fetch(`/api/licenses/${licenseId}/documents/${docId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.licenses)) {
        setLocalCachedLicenses(data.licenses);
        return data.licenses;
      }
    }
  } catch (err) {
    console.warn('Erro ao remover documento no servidor:', err);
  }

  // Fallback local
  const list = getLocalCachedLicenses();
  const idx = list.findIndex((l) => l.id === licenseId);
  if (idx >= 0) {
    const lic = list[idx];
    if (Array.isArray(lic.documents)) {
      const docIdx = lic.documents.findIndex((d) => d.id === docId);
      if (docIdx >= 0) {
        const removed = lic.documents[docIdx];
        lic.documents.splice(docIdx, 1);
        lic.documentStatus = computeDocumentStatus(lic);
        const today = new Date().toISOString().split('T')[0];
        const nowIso = new Date().toISOString();
        lic.history = [
          {
            id: `hist-lic-${Date.now()}`,
            date: today,
            timestamp: nowIso,
            action: 'DOCUMENT_REMOVED',
            description: `Documento "${removed.name}" removido.`,
            user,
          },
          ...(lic.history || []),
        ];
        lic.updatedAt = today;
        setLocalCachedLicenses(list);
      }
    }
  }
  return list;
}

export function getLocalCachedLicenses(): SoftwareLicense[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_LICENSES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Erro ao ler cache local de licenças:', err);
  }
  return [];
}

export function setLocalCachedLicenses(licenses: SoftwareLicense[]) {
  try {
    localStorage.setItem(LOCAL_STORAGE_LICENSES_KEY, JSON.stringify(licenses));
  } catch (err) {
    console.warn('Erro ao salvar cache local de licenças:', err);
  }
}

export async function fetchLicenses(): Promise<SoftwareLicense[]> {
  try {
    const response = await fetch('/api/licenses');
    if (response.ok) {
      const data = await response.json();
      if (data && Array.isArray(data.licenses)) {
        setLocalCachedLicenses(data.licenses);
        return data.licenses;
      }
    }
  } catch (err) {
    console.warn('Servidor offline para licenças, usando cache local:', err);
  }
  return getLocalCachedLicenses();
}

export async function saveSoftwareLicense(license: Partial<SoftwareLicense>): Promise<SoftwareLicense[]> {
  try {
    const response = await fetch('/api/licenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(license),
    });
    if (response.ok) {
      const data = await response.json();
      if (data && Array.isArray(data.licenses)) {
        setLocalCachedLicenses(data.licenses);
        return data.licenses;
      }
    }
  } catch (err) {
    console.warn('Erro ao salvar licença no servidor:', err);
  }

  // Fallback to local
  const list = getLocalCachedLicenses();
  const today = new Date().toISOString().split('T')[0];
  const nowIso = new Date().toISOString();
  const id = license.id || `lic-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const idx = list.findIndex((l) => l.id === id);

  const totalSeats = Number(license.totalSeats) >= 0 ? Number(license.totalSeats) : 1;

  if (idx >= 0) {
    const existing = list[idx];
    const docs = Array.isArray(license.documents) ? license.documents : existing.documents || [];
    const invoiceNumber = license.invoiceNumber !== undefined ? license.invoiceNumber : existing.invoiceNumber;
    const contractNumber = license.contractNumber !== undefined ? license.contractNumber : existing.contractNumber;
    const supplier = license.supplier !== undefined ? license.supplier : existing.supplier;

    const updated: SoftwareLicense = {
      ...existing,
      ...license,
      totalSeats,
      softwareName: license.softwareName || existing.softwareName,
      vendor: license.vendor || existing.vendor,
      documents: docs,
      documentStatus: computeDocumentStatus({
        documents: docs,
        invoiceNumber,
        contractNumber,
        supplier,
      }),
      updatedAt: today,
      history: [
        {
          id: `hist-${Date.now()}`,
          date: today,
          timestamp: nowIso,
          action: 'UPDATED',
          description: 'Licença atualizada localmente.',
          user: license.user || 'Administrador SAM',
        },
        ...(existing.history || []),
      ],
    } as SoftwareLicense;
    list[idx] = updated;
  } else {
    const docs = Array.isArray(license.documents) ? license.documents : [];
    const invoiceNumber = license.invoiceNumber || '';
    const contractNumber = license.contractNumber || '';
    const supplier = license.supplier || '';

    const created: SoftwareLicense = {
      id,
      licenseCode: license.licenseCode || `LIC-${(license.softwareName || 'SW').toUpperCase().slice(0, 6)}-${Math.floor(100 + Math.random() * 900)}`,
      softwareName: license.softwareName || 'Software',
      vendor: license.vendor || 'Fabricante',
      edition: license.edition || '',
      versionCoverage: license.versionCoverage || 'Todas as versões permitidas pelo contrato',
      licenseType: license.licenseType || 'QUANTITY',
      totalSeats,
      invoiceNumber,
      invoiceSeries: license.invoiceSeries || '',
      invoiceDate: license.invoiceDate || '',
      supplier,
      purchaseOrder: license.purchaseOrder || '',
      contractNumber,
      serialNumber: license.serialNumber || '',
      acquisitionDate: license.acquisitionDate || today,
      expirationDate: license.expirationDate || null,
      documents: docs,
      documentStatus: computeDocumentStatus({
        documents: docs,
        invoiceNumber,
        contractNumber,
        supplier,
      }),
      assignedComputers: license.assignedComputers || [],
      individualSeats: license.individualSeats || [],
      status: license.status || 'ACTIVE',
      notes: license.notes || '',
      cost: license.cost,
      department: license.department || 'Geral',
      user: license.user || 'Administrador SAM',
      createdAt: today,
      updatedAt: today,
      history: [
        {
          id: `hist-${Date.now()}`,
          date: today,
          timestamp: nowIso,
          action: 'CREATED',
          description: `Licença criada com ${totalSeats} assento(s).`,
          user: license.user || 'Administrador SAM',
        },
      ],
    };
    list.unshift(created);
  }

  setLocalCachedLicenses(list);
  return list;
}

export async function deleteSoftwareLicense(id: string): Promise<SoftwareLicense[]> {
  try {
    const response = await fetch(`/api/licenses/${id}`, {
      method: 'DELETE',
    });
    if (response.ok) {
      const data = await response.json();
      if (data && Array.isArray(data.licenses)) {
        setLocalCachedLicenses(data.licenses);
        return data.licenses;
      }
    }
  } catch (err) {
    console.warn('Erro ao deletar licença no servidor:', err);
  }

  const list = getLocalCachedLicenses().filter((l) => l.id !== id);
  setLocalCachedLicenses(list);
  return list;
}

export interface BindComputerOptions {
  computerName: string;
  assetTag?: string;
  location?: string;
  responsibleUser?: string;
  notes?: string;
  user?: string;
  seatNumber?: string;
}

export async function bindComputerToLicense(
  licenseId: string,
  params: string | BindComputerOptions,
  user: string = 'Administrador SAM',
  seatNumber?: string,
  notes?: string
): Promise<SoftwareLicense[]> {
  const payload: BindComputerOptions =
    typeof params === 'string'
      ? {
          computerName: params,
          user,
          seatNumber,
          notes,
        }
      : params;

  if (!payload.user) {
    payload.user = user;
  }

  try {
    const response = await fetch(`/api/licenses/${licenseId}/bind`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (response.ok) {
      const data = await response.json();
      if (data && Array.isArray(data.licenses)) {
        setLocalCachedLicenses(data.licenses);
        return data.licenses;
      }
    }
  } catch (err) {
    console.warn('Erro ao vincular computador no servidor:', err);
  }

  const list = getLocalCachedLicenses();
  const idx = list.findIndex((l) => l.id === licenseId);
  if (idx >= 0) {
    const clean = payload.computerName.trim();
    const lic = list[idx];
    if (!lic.assignments) lic.assignments = [];

    const existingAsgnIdx = lic.assignments.findIndex(
      (a) => a.status === 'ACTIVE' && a.computerName.toLowerCase() === clean.toLowerCase()
    );

    const nowIso = new Date().toISOString();
    if (existingAsgnIdx >= 0) {
      const ex = lic.assignments[existingAsgnIdx];
      ex.assetTag = payload.assetTag !== undefined ? payload.assetTag : ex.assetTag;
      ex.location = payload.location !== undefined ? payload.location : ex.location;
      ex.responsibleUser = payload.responsibleUser !== undefined ? payload.responsibleUser : ex.responsibleUser;
      ex.notes = payload.notes !== undefined ? payload.notes : ex.notes;
    } else {
      lic.assignments.push({
        id: `asgn-local-${Date.now()}`,
        licenseId: lic.id,
        licenseCode: lic.licenseCode,
        computerName: clean,
        assetTag: payload.assetTag || '',
        location: payload.location || '',
        responsibleUser: payload.responsibleUser || '',
        notes: payload.notes || '',
        assignedAt: nowIso,
        status: 'ACTIVE',
        seatNumber: payload.seatNumber,
      });
    }

    lic.assignedComputers = lic.assignments
      .filter((a) => a.status === 'ACTIVE')
      .map((a) => a.computerName);

    setLocalCachedLicenses(list);
  }
  return list;
}

export async function updateLicenseAssignment(
  licenseId: string,
  assignmentId: string,
  data: { assetTag?: string; location?: string; responsibleUser?: string; notes?: string; user?: string }
): Promise<SoftwareLicense[]> {
  try {
    const response = await fetch(`/api/licenses/${licenseId}/assignments/${assignmentId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (response.ok) {
      const resData = await response.json();
      if (resData && Array.isArray(resData.licenses)) {
        setLocalCachedLicenses(resData.licenses);
        return resData.licenses;
      }
    }
  } catch (err) {
    console.warn('Erro ao atualizar vínculo no servidor:', err);
  }

  const list = getLocalCachedLicenses();
  const idx = list.findIndex((l) => l.id === licenseId);
  if (idx >= 0 && Array.isArray(list[idx].assignments)) {
    const asgn = list[idx].assignments!.find((a) => a.id === assignmentId);
    if (asgn) {
      if (data.assetTag !== undefined) asgn.assetTag = data.assetTag;
      if (data.location !== undefined) asgn.location = data.location;
      if (data.responsibleUser !== undefined) asgn.responsibleUser = data.responsibleUser;
      if (data.notes !== undefined) asgn.notes = data.notes;
      setLocalCachedLicenses(list);
    }
  }
  return list;
}

export async function unbindComputerFromLicense(
  licenseId: string,
  computerName: string,
  user: string = 'Administrador SAM',
  reason: string = 'Desvinculação manual'
): Promise<SoftwareLicense[]> {
  try {
    const response = await fetch(`/api/licenses/${licenseId}/unbind`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ computerName, user, reason }),
    });
    if (response.ok) {
      const data = await response.json();
      if (data && Array.isArray(data.licenses)) {
        setLocalCachedLicenses(data.licenses);
        return data.licenses;
      }
    }
  } catch (err) {
    console.warn('Erro ao desvincular computador no servidor:', err);
  }

  const list = getLocalCachedLicenses();
  const idx = list.findIndex((l) => l.id === licenseId);
  if (idx >= 0) {
    const clean = computerName.trim().toLowerCase();
    const lic = list[idx];
    const nowIso = new Date().toISOString();

    if (Array.isArray(lic.assignments)) {
      for (const asgn of lic.assignments) {
        if (asgn.status === 'ACTIVE' && asgn.computerName.toLowerCase() === clean) {
          asgn.status = 'INACTIVE';
          asgn.unassignedAt = nowIso;
          asgn.unassignReason = reason;
        }
      }
    }

    lic.assignedComputers = (lic.assignedComputers || []).filter(
      (c) => c.toLowerCase() !== clean
    );
    setLocalCachedLicenses(list);
  }
  return list;
}

export async function resetLicensesToDefault(): Promise<SoftwareLicense[]> {
  try {
    const response = await fetch('/api/licenses/reset-default', {
      method: 'POST',
    });
    if (response.ok) {
      const data = await response.json();
      if (data && Array.isArray(data.licenses)) {
        setLocalCachedLicenses(data.licenses);
        return data.licenses;
      }
    }
  } catch (err) {
    console.warn('Erro ao resetar licenças no servidor:', err);
  }
  return [];
}

/**
 * Normalizes software strings for matching (removes symbols, extra spaces, accents)
 */
function normalizeMatchKey(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Reconciles OCS detected installations with registered corporate licenses.
 * Applies the core business rules:
 * - Computer is unique per software installation (COMPUTADOR + SOFTWARE).
 * - Match installations to licenses by software normalized name / alias.
 * - Calculate acquired, in-use, available, detected, excess, and status.
 * - Categorize each computer as LICENCIADO or SEM_LICENCA / EXCEDENTE.
 */
export function calculateLicenseReconciliation(
  licenses: SoftwareLicense[],
  softwareItems: SoftwareItem[]
): {
  summaries: SoftwareLicenseSummary[];
  globalStats: GlobalLicenseStats;
} {
  const today = new Date().toISOString().split('T')[0];

  // 1. Group OCS items by normalized software name and gather unique computers
  const detectedBySoftware = new Map<
    string,
    {
      softwareName: string;
      vendor: string;
      category: string;
      computers: Map<string, { computerName: string; version?: string }>;
    }
  >();

  for (const item of softwareItems) {
    const normName = item.normalizedName || item.rawName;
    const key = normName.trim().toLowerCase();

    if (!detectedBySoftware.has(key)) {
      detectedBySoftware.set(key, {
        softwareName: normName,
        vendor: item.vendor || 'Desconhecido',
        category: item.category || 'Aplicativo',
        computers: new Map(),
      });
    }

    const entry = detectedBySoftware.get(key)!;
    if (item.vendor && item.vendor !== 'Desconhecido') {
      entry.vendor = item.vendor;
    }

    // Process computers for this item
    const compNames = item.computerNames && item.computerNames.length > 0
      ? item.computerNames
      : item.rawComputer
      ? [item.rawComputer]
      : [];

    for (const comp of compNames) {
      const cleanComp = comp.trim();
      if (!cleanComp) continue;
      const compKey = cleanComp.toLowerCase();
      if (!entry.computers.has(compKey)) {
        entry.computers.set(compKey, {
          computerName: cleanComp,
          version: item.version,
        });
      }
    }
  }

  // 2. Map all registered licenses and build software summaries
  // We'll unite all known softwares (either registered in licenses OR found in OCS)
  const allSoftwareKeys = new Set<string>();

  // Add all licenses' software names
  for (const lic of licenses) {
    allSoftwareKeys.add(lic.softwareName.trim().toLowerCase());
  }

  // Add all detected softwares from OCS
  for (const key of detectedBySoftware.keys()) {
    allSoftwareKeys.add(key);
  }

  const summaries: SoftwareLicenseSummary[] = [];

  for (const sKey of allSoftwareKeys) {
    // Find matching licenses
    const matchingLicenses = licenses.filter((l) => {
      const licKey = l.softwareName.trim().toLowerCase();
      if (licKey === sKey) return true;
      // fuzzy / substring match
      const n1 = normalizeMatchKey(l.softwareName);
      const n2 = normalizeMatchKey(sKey);
      return n1.includes(n2) || n2.includes(n1);
    });

    const detectedInfo = detectedBySoftware.get(sKey);
    const softwareName = matchingLicenses[0]?.softwareName || detectedInfo?.softwareName || sKey;
    const vendor = matchingLicenses[0]?.vendor || detectedInfo?.vendor || 'Desconhecido';
    const category = detectedInfo?.category || 'Aplicativo';

    // Calculate total acquired seats (only active and non-expired licenses)
    let totalAcquired = 0;
    let allExpired = matchingLicenses.length > 0;

    for (const lic of matchingLicenses) {
      const isExpired = lic.expirationDate && lic.expirationDate < today;
      if (!isExpired && lic.status === 'ACTIVE') {
        totalAcquired += Number(lic.totalSeats) || 0;
        allExpired = false;
      }
    }

    // Map of active explicit assignments for matching licenses
    interface ActiveAsgnInfo {
      assignmentId: string;
      licenseId: string;
      licenseCode: string;
      computerName: string;
      assetTag?: string;
      location?: string;
      responsibleUser?: string;
      notes?: string;
      assignedAt?: string;
      seatNumber?: string;
    }
    const activeAssignmentsMap = new Map<string, ActiveAsgnInfo>();

    for (const lic of matchingLicenses) {
      if (Array.isArray(lic.assignments) && lic.assignments.length > 0) {
        for (const asgn of lic.assignments) {
          if (asgn.status === 'ACTIVE' && asgn.computerName) {
            const cKey = asgn.computerName.toLowerCase().trim();
            activeAssignmentsMap.set(cKey, {
              assignmentId: asgn.id,
              licenseId: lic.id,
              licenseCode: lic.licenseCode,
              computerName: asgn.computerName,
              assetTag: asgn.assetTag,
              location: asgn.location,
              responsibleUser: asgn.responsibleUser,
              notes: asgn.notes,
              assignedAt: asgn.assignedAt,
              seatNumber: asgn.seatNumber,
            });
          }
        }
      } else if (Array.isArray(lic.assignedComputers)) {
        for (const c of lic.assignedComputers) {
          if (c && c.trim()) {
            const cKey = c.toLowerCase().trim();
            if (!activeAssignmentsMap.has(cKey)) {
              activeAssignmentsMap.set(cKey, {
                assignmentId: `asgn-legacy-${lic.id}-${cKey}`,
                licenseId: lic.id,
                licenseCode: lic.licenseCode,
                computerName: c.trim(),
              });
            }
          }
        }
      }
    }

    // List of detected computers from OCS
    const detectedCompList = detectedInfo ? Array.from(detectedInfo.computers.values()) : [];
    const totalDetected = detectedCompList.length;

    // Build assignment list
    const detectedComputers: DetectedComputerAssignment[] = [];
    const assignedComputerList: string[] = [];

    // Add detected computers from OCS scan
    for (const compObj of detectedCompList) {
      const cKey = compObj.computerName.toLowerCase().trim();
      const asgn = activeAssignmentsMap.get(cKey);
      const isExplicitlyBound = !!asgn;
      const primaryLicense = matchingLicenses.find((l) => l.id === asgn?.licenseId) || matchingLicenses[0];

      // A computer is licensed ONLY if it has an active license assignment
      const isLicensed = isExplicitlyBound;

      if (isLicensed) {
        assignedComputerList.push(compObj.computerName);
      }

      detectedComputers.push({
        computerName: compObj.computerName,
        softwareName,
        version: compObj.version,
        isLicensed,
        assignedLicenseId: isLicensed ? (asgn?.licenseId || primaryLicense?.id) : undefined,
        assignedLicenseCode: isLicensed ? (asgn?.licenseCode || primaryLicense?.licenseCode) : undefined,
        assignmentId: asgn?.assignmentId,
        assetTag: asgn?.assetTag,
        location: asgn?.location,
        responsibleUser: asgn?.responsibleUser,
        assignmentNotes: asgn?.notes,
        assignedAt: asgn?.assignedAt,
        seatNumber: asgn?.seatNumber,
        manualBind: isExplicitlyBound,
      });
    }

    // Also include explicitly bound computers not in OCS scan if any
    for (const [cKey, asgn] of activeAssignmentsMap.entries()) {
      const alreadyInList = detectedComputers.some(
        (dc) => dc.computerName.toLowerCase().trim() === cKey
      );
      if (!alreadyInList) {
        assignedComputerList.push(asgn.computerName);
        detectedComputers.push({
          computerName: asgn.computerName,
          softwareName,
          isLicensed: true,
          assignedLicenseId: asgn.licenseId,
          assignedLicenseCode: asgn.licenseCode,
          assignmentId: asgn.assignmentId,
          assetTag: asgn.assetTag,
          location: asgn.location,
          responsibleUser: asgn.responsibleUser,
          assignmentNotes: asgn.notes,
          assignedAt: asgn.assignedAt,
          seatNumber: asgn.seatNumber,
          manualBind: true,
        });
      }
    }

    // Mathematical calculations strictly based on active assignments
    const activeExplicitCount = activeAssignmentsMap.size;
    const totalInUse = activeExplicitCount;
    const totalAvailable = Math.max(0, totalAcquired - totalInUse);
    const excess = Math.max(0, totalInUse - totalAcquired);

    // Determine status according to specified business rules:
    // 1. licenças = 0 -> SEM_LICENCA
    // 2. todas as licenças expiradas -> EXPIRADA
    // 3. Em uso > adquiridas -> EXCEDENTE ("LICENÇA MÁXIMA ATINGIDA")
    // 4. Em uso = adquiridas -> LIMITE_ATINGIDO ("LIMITE ATINGIDO")
    // 5. Em uso < adquiridas -> DISPONIVEL ("LICENÇAS DISPONÍVEIS")
    let status: LicenseStatus = 'SEM_LICENCA';

    if (matchingLicenses.length === 0 || totalAcquired === 0) {
      status = 'SEM_LICENCA';
    } else if (allExpired) {
      status = 'EXPIRADA';
    } else if (totalInUse > totalAcquired) {
      status = 'EXCEDENTE';
    } else if (totalInUse === totalAcquired) {
      status = 'LIMITE_ATINGIDO';
    } else {
      status = 'DISPONIVEL';
    }

    // Determine document status across all matching licenses
    let summaryDocStatus: import('../types').LicenseDocumentStatus = 'SEM_DOCUMENTACAO';
    if (matchingLicenses.length > 0) {
      const anyOk = matchingLicenses.some(l => l.documentStatus === 'OK');
      const anyPending = matchingLicenses.some(l => l.documentStatus === 'PENDENTE');
      if (anyOk) {
        summaryDocStatus = 'OK';
      } else if (anyPending) {
        summaryDocStatus = 'PENDENTE';
      }
    }

    summaries.push({
      softwareName,
      vendor,
      category,
      totalAcquired,
      totalInUse,
      totalAvailable,
      totalDetected,
      excess,
      status,
      documentStatus: summaryDocStatus,
      licenses: matchingLicenses,
      assignedComputers: assignedComputerList,
      detectedComputers,
    });
  }

  // Sort summaries: problem softwares first (EXCEDENTE, SEM_LICENCA, LIMITE_ATINGIDO, EXPIRADA), then alphabetical
  summaries.sort((a, b) => {
    const priorityOrder: Record<LicenseStatus, number> = {
      EXCEDENTE: 1,
      SEM_LICENCA: 2,
      EXPIRADA: 3,
      LIMITE_ATINGIDO: 4,
      DISPONIVEL: 5,
    };
    const diff = (priorityOrder[a.status] || 99) - (priorityOrder[b.status] || 99);
    if (diff !== 0) return diff;
    return a.softwareName.localeCompare(b.softwareName);
  });

  // Calculate Global Stats
  let totalLicenses = 0;
  let inUseLicenses = 0;
  let availableLicenses = 0;
  let excessLicenses = 0;
  let problemSoftwares = 0;
  let expiredLicenses = 0;
  let pendingDocumentsCount = 0;

  for (const s of summaries) {
    totalLicenses += s.totalAcquired;
    inUseLicenses += s.totalInUse;
    availableLicenses += s.totalAvailable;
    excessLicenses += s.excess;

    if (s.status === 'EXCEDENTE' || s.status === 'SEM_LICENCA' || s.status === 'EXPIRADA') {
      problemSoftwares++;
    }
    if (s.status === 'EXPIRADA') {
      expiredLicenses += s.totalAcquired;
    }
    if (s.totalAcquired > 0 && s.documentStatus !== 'OK') {
      pendingDocumentsCount++;
    }
  }

  return {
    summaries,
    globalStats: {
      totalLicenses,
      inUseLicenses,
      availableLicenses,
      excessLicenses,
      problemSoftwares,
      totalSoftwaresMonitored: summaries.length,
      expiredLicenses,
      pendingDocumentsCount,
    },
  };
}
