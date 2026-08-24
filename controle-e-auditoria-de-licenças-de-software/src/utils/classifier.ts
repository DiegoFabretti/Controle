import {
  ExactClassification,
  ClassificationOrigin,
  RecognitionStatus,
  ConfidenceLevel,
  GroupedSoftwareItem,
  KnowledgeBaseRule,
  SoftwareItem,
  SuggestedAction,
  WorkflowStatus,
  SoftwareDatabaseEntry,
  SoftwareType,
  CorporateRule,
} from '../types';
import { INITIAL_KNOWLEDGE_BASE } from '../data/knowledgeBase';
import { normalizeSoftwareName } from './normalizer';
import { getLocalCachedDatabase, getLocalCorporateRules } from '../services/databaseService';

const LOCAL_STORAGE_KB_KEY = 'ocs_sam_custom_knowledge_base';

/**
 * Loads custom knowledge base rules from local storage merged with built-in rules
 */
export function getMergedKnowledgeBase(): KnowledgeBaseRule[] {
  try {
    const customJson = localStorage.getItem(LOCAL_STORAGE_KB_KEY);
    if (customJson) {
      const customRules: KnowledgeBaseRule[] = JSON.parse(customJson);
      const customMap = new Map(customRules.map((r) => [r.matchPattern.toLowerCase(), r]));
      const defaults = INITIAL_KNOWLEDGE_BASE.filter(
        (def) => !customMap.has(def.matchPattern.toLowerCase())
      );
      return [...customRules, ...defaults];
    }
  } catch (err) {
    console.error('Erro ao ler base de conhecimento customizada:', err);
  }
  return INITIAL_KNOWLEDGE_BASE;
}

/**
 * Map legacy or auxiliary classifications to ExactClassification
 */
export function mapToExactClassification(val: string): ExactClassification {
  const norm = String(val).toUpperCase().trim();
  if (norm === 'MICROSOFT') return 'MICROSOFT';
  if (norm === 'LICENCA_EMPRESA' || norm === 'LICENÇA DISPONIBILIZADA PELA EMPRESA' || norm === 'LICENCA EMPRESA') return 'LICENCA_EMPRESA';
  if (norm === 'SOFTWARE_GRATUITO' || norm === 'GRATUITO' || norm === 'SOFTWARE GRATUITO' || norm === 'FREEWARE') return 'SOFTWARE_GRATUITO';
  if (norm === 'FORA_DO_ESCOPO' || norm === 'FORA DO ESCOPO' || norm === 'COMPONENTE' || norm === 'DRIVER') return 'FORA_DO_ESCOPO';
  return 'VERIFICAR_LICENCA';
}

function getWorkflowDefaults(classification: ExactClassification): {
  workflowStatus: WorkflowStatus;
  suggestedAction: SuggestedAction;
} {
  switch (classification) {
    case 'MICROSOFT':
      return { workflowStatus: 'IGNORED_MICROSOFT', suggestedAction: 'Nenhuma ação necessária' };
    case 'SOFTWARE_GRATUITO':
      return { workflowStatus: 'FREEWARE_APPROVED', suggestedAction: 'Nenhuma ação necessária' };
    case 'LICENCA_EMPRESA':
      return { workflowStatus: 'COMMERCIAL_APPROVED', suggestedAction: 'Nenhuma ação necessária' };
    case 'FORA_DO_ESCOPO':
      return { workflowStatus: 'OUT_OF_SCOPE', suggestedAction: 'Nenhuma ação necessária' };
    default:
      return { workflowStatus: 'PENDING_REVIEW', suggestedAction: 'Verificar licença' };
  }
}

/**
 * Classifies a single raw software item using:
 * 1. Persistent Corporate Database (MANUAL & Knowledge Base entries)
 * 2. Active Corporate Rules (e.g. Microsoft EA Policy, Vendor Agreements)
 * 3. Components, Drivers, Updaters, Libraries & Background Services -> FORA_DO_ESCOPO
 * 4. Catalog Rules & Knowledge Base
 * 5. Intelligent Heuristics
 * 6. Non-Recognized New Software Fallback
 */
export function classifySoftware(
  rawName: string,
  rawVendor?: string,
  rawVersion?: string,
  rawComputer?: string,
  databaseEntries: SoftwareDatabaseEntry[] = getLocalCachedDatabase(),
  corporateRules: CorporateRule[] = getLocalCorporateRules(),
  knowledgeBase: KnowledgeBaseRule[] = getMergedKnowledgeBase()
): SoftwareItem {
  const normalized = normalizeSoftwareName(rawName, rawVendor, rawVersion, rawComputer);
  const searchString = `${normalized.rawName} ${normalized.normalizedName} ${normalized.vendor}`.toLowerCase();
  const normNameLower = normalized.normalizedName.toLowerCase().trim();
  const rawNameLower = normalized.rawName.toLowerCase().trim();

  // =========================================================================
  // PRIORITY 1: Persistent Software Database (Manual, Knowledge Base, Catalog, Import)
  // =========================================================================
  const dbMatch = databaseEntries.find((entry) => {
    if (entry.status === 'INACTIVE' || entry.status === 'ARCHIVED') return false;
    const entryNorm = entry.normalizedName.toLowerCase().trim();
    if (entryNorm === normNameLower) return true;
    if (entry.aliases && entry.aliases.some((alias) => alias.toLowerCase().trim() === normNameLower || alias.toLowerCase().trim() === rawNameLower)) {
      return true;
    }
    if (entry.rawNamePattern && rawNameLower.includes(entry.rawNamePattern.toLowerCase().trim())) {
      return true;
    }
    return false;
  });

  if (dbMatch) {
    const classification = dbMatch.classification;
    const { workflowStatus, suggestedAction } = getWorkflowDefaults(classification);

    return {
      id: `sw-${Math.random().toString(36).substring(2, 9)}`,
      rawName: normalized.rawName,
      rawVendor: normalized.rawVendor,
      rawVersion: normalized.rawVersion,
      rawComputer: normalized.rawComputer,
      normalizedName: dbMatch.normalizedName || normalized.normalizedName,
      vendor: dbMatch.vendor && dbMatch.vendor !== 'Desconhecido' ? dbMatch.vendor : normalized.vendor,
      version: normalized.version,
      edition: normalized.edition,
      architecture: normalized.architecture,
      softwareType: dbMatch.softwareType || normalized.softwareType,
      category: dbMatch.category || 'Software Cadastrado',
      classification,
      origin: dbMatch.origin || 'MANUAL',
      recognitionStatus: 'RECONHECIDO_USER',
      isNewSoftware: false,
      confidence: dbMatch.confidence || 'ALTA',
      reason: dbMatch.reason || `Classificação salva na Base de Conhecimento por ${dbMatch.user || 'Administrador'} em ${dbMatch.updatedAt || 'data do cadastro'}.`,
      observation: dbMatch.notes || 'Decisão administrativa corporativa registrada na Base de Conhecimento.',
      suggestedAction,
      sourceRef: dbMatch.source || `Base de Conhecimento (ID: ${dbMatch.id})`,
      workflowStatus,
      databaseEntryId: dbMatch.id,
      databaseHistory: dbMatch.history,
      computerCount: 1,
      computerNames: rawComputer ? [rawComputer] : [],
      analyzedAt: new Date().toISOString(),
      classificationDate: dbMatch.updatedAt,
      lastClassificationUser: dbMatch.user,
      licenseNotes: dbMatch.notes,
      notes: dbMatch.notes,
    };
  }

  // Priority 2: explicit corporate policy by manufacturer. This takes precedence
  // over the public catalog because it represents a local licensing decision.
  const corporateRule = corporateRules.find((rule) => {
    const pattern = rule.vendorPattern?.trim().toLowerCase();
    return Boolean(rule.isActive && pattern && searchString.includes(pattern));
  });

  if (corporateRule) {
    const { workflowStatus, suggestedAction } = getWorkflowDefaults(corporateRule.classification);
    return {
      id: `sw-${Math.random().toString(36).substring(2, 9)}`,
      rawName: normalized.rawName,
      rawVendor: normalized.rawVendor,
      rawVersion: normalized.rawVersion,
      rawComputer: normalized.rawComputer,
      normalizedName: normalized.normalizedName,
      vendor: normalized.vendor,
      version: normalized.version,
      edition: normalized.edition,
      architecture: normalized.architecture,
      softwareType: corporateRule.softwareType || normalized.softwareType,
      category: 'Regra corporativa',
      classification: corporateRule.classification,
      origin: 'REGRA_EMPRESA',
      recognitionStatus: 'AUTOMATIC_RULE',
      isNewSoftware: false,
      confidence: 'ALTA',
      reason: corporateRule.reason,
      observation: 'Classificação aplicada por regra corporativa ativa.',
      suggestedAction,
      sourceRef: corporateRule.source || `Regra corporativa: ${corporateRule.vendorPattern}`,
      workflowStatus,
      computerCount: 1,
      computerNames: rawComputer ? [rawComputer] : [],
      analyzedAt: new Date().toISOString(),
      classificationDate: corporateRule.updatedAt,
      lastClassificationUser: corporateRule.user,
    };
  }

  // Priority 3: public knowledge-base catalog. Invalid custom regexes are ignored
  // so a malformed browser-stored rule cannot interrupt an entire audit.
  const knowledgeRule = knowledgeBase.find((rule) => {
    const pattern = rule.matchPattern?.trim();
    if (!pattern) return false;
    if (rule.matchType === 'exact') return searchString === pattern.toLowerCase();
    if (rule.matchType === 'regex') {
      try {
        return new RegExp(pattern, 'i').test(searchString);
      } catch {
        return false;
      }
    }
    return searchString.includes(pattern.toLowerCase());
  });

  if (knowledgeRule) {
    const { workflowStatus, suggestedAction } = getWorkflowDefaults(knowledgeRule.classification);
    return {
      id: `sw-${Math.random().toString(36).substring(2, 9)}`,
      rawName: normalized.rawName,
      rawVendor: normalized.rawVendor,
      rawVersion: normalized.rawVersion,
      rawComputer: normalized.rawComputer,
      normalizedName: knowledgeRule.normalizedName || normalized.normalizedName,
      vendor: knowledgeRule.vendor || normalized.vendor,
      version: normalized.version,
      edition: normalized.edition,
      architecture: normalized.architecture,
      softwareType: knowledgeRule.softwareType || normalized.softwareType,
      category: knowledgeRule.category || 'Catálogo de software',
      classification: knowledgeRule.classification,
      origin: 'BASE_INICIAL',
      recognitionStatus: 'RECONHECIDO_AUTOMATICO',
      isNewSoftware: false,
      confidence: knowledgeRule.confidence || 'ALTA',
      reason: knowledgeRule.reason,
      observation: knowledgeRule.observation,
      suggestedAction: knowledgeRule.suggestedAction || suggestedAction,
      sourceRef: knowledgeRule.sourceRef,
      workflowStatus,
      computerCount: 1,
      computerNames: rawComputer ? [rawComputer] : [],
      analyzedAt: new Date().toISOString(),
      classificationDate: knowledgeRule.updatedAt,
    };
  }

  // =========================================================================
  // RULE PADRÃO CONSERVADORA: Softwares não cadastrados na Base iniciam como VERIFICAR_LICENCA
  // A Base de Conhecimento permanece limpa para posterior alteração manual.
  // =========================================================================
  return {
    id: `sw-${Math.random().toString(36).substring(2, 9)}`,
    rawName: normalized.rawName,
    rawVendor: normalized.rawVendor,
    rawVersion: normalized.rawVersion,
    rawComputer: normalized.rawComputer,
    normalizedName: normalized.normalizedName,
    vendor: normalized.vendor,
    version: normalized.version,
    edition: normalized.edition,
    architecture: normalized.architecture,
    softwareType: normalized.softwareType,
    category: 'Auditoria SAM',
    classification: 'VERIFICAR_LICENCA',
    origin: 'AUTOMATICA',
    recognitionStatus: 'NAO_RECONHECIDO',
    isNewSoftware: true,
    confidence: 'ALTA',
    reason: 'Classificação conservadora inicial: Todo software detectado no OCS deve ser verificado quanto ao licenciamento corporativo.',
    observation: 'Iniciado preventivamente como Verificar Licença. Cadastre licenças na Gestão de Licenças ou cadastre o software na Base de Conhecimento.',
    suggestedAction: 'Verificar licença',
    sourceRef: 'Auditoria Conservadora SAM',
    workflowStatus: 'PENDING_REVIEW',
    computerCount: 1,
    computerNames: rawComputer ? [rawComputer] : [],
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Deduplicates and groups software list by normalized product name
 */
export function groupSoftwareList(items: SoftwareItem[]): GroupedSoftwareItem[] {
  const map = new Map<string, GroupedSoftwareItem>();

  for (const item of items) {
    const key = item.normalizedName.toLowerCase().trim();
    if (!map.has(key)) {
      map.set(key, {
        normalizedName: item.normalizedName,
        vendor: item.vendor,
        category: item.category,
        softwareType: item.softwareType,
        classification: item.classification,
        origin: item.origin || 'AUTOMATICA',
        recognitionStatus: item.recognitionStatus || 'RECONHECIDO_AUTOMATICO',
        isNewSoftware: item.isNewSoftware,
        confidence: item.confidence,
        reason: item.reason,
        observation: item.observation,
        suggestedAction: item.suggestedAction,
        sourceRef: item.sourceRef,
        totalInstallations: 1,
        distinctVersions: item.version && item.version !== 'Não informada' ? [item.version] : [],
        rawNames: [item.rawName],
        rawVendors: item.rawVendor ? [item.rawVendor] : item.vendor ? [item.vendor] : [],
        rawComputers: item.rawComputer ? [item.rawComputer] : [],
        items: [item],
        workflowStatus: item.workflowStatus,
        classificationDate: item.classificationDate,
        lastClassificationUser: item.lastClassificationUser,
        notes: item.notes,
      });
    } else {
      const existing = map.get(key)!;
      existing.totalInstallations += 1;
      existing.items.push(item);

      if (item.version && item.version !== 'Não informada' && !existing.distinctVersions.includes(item.version)) {
        existing.distinctVersions.push(item.version);
      }

      if (!existing.rawNames.includes(item.rawName)) {
        existing.rawNames.push(item.rawName);
      }

      if (item.rawVendor && !existing.rawVendors.includes(item.rawVendor)) {
        existing.rawVendors.push(item.rawVendor);
      }

      if (item.rawComputer && !existing.rawComputers.includes(item.rawComputer)) {
        existing.rawComputers.push(item.rawComputer);
      }

      // Manual origin always overrides automatic for the whole group
      if (item.origin === 'MANUAL') {
        existing.origin = 'MANUAL';
        existing.classification = item.classification;
        existing.recognitionStatus = item.recognitionStatus;
        existing.isNewSoftware = false;
        existing.classificationDate = item.classificationDate;
        existing.lastClassificationUser = item.lastClassificationUser;
        existing.notes = item.notes;
        existing.suggestedAction = item.suggestedAction;
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => {
    // Sort order: VERIFICAR_LICENCA -> LICENCA_EMPRESA -> SOFTWARE_GRATUITO -> FORA_DO_ESCOPO -> MICROSOFT
    const order: Record<ExactClassification, number> = {
      VERIFICAR_LICENCA: 1,
      LICENCA_EMPRESA: 2,
      SOFTWARE_GRATUITO: 3,
      FORA_DO_ESCOPO: 4,
      MICROSOFT: 5,
    };
    const orderA = order[a.classification] || 99;
    const orderB = order[b.classification] || 99;
    if (orderA !== orderB) {
      return orderA - orderB;
    }
    return b.totalInstallations - a.totalInstallations;
  });
}
