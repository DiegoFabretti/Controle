import * as XLSX from 'xlsx';
import {
  GroupedSoftwareItem,
  SoftwareItem,
  ExactClassification,
  SoftwareLicenseSummary,
  SoftwareLicense,
  GlobalLicenseStats,
} from '../types';

export function getClassificationLabel(type: ExactClassification | string): string {
  switch (type) {
    case 'VERIFICAR_LICENCA':
      return 'Verificar licença';
    case 'LICENCA_EMPRESA':
      return 'Licença disponibilizada pela empresa';
    case 'SOFTWARE_GRATUITO':
      return 'Software gratuito';
    case 'MICROSOFT':
      return 'Microsoft (Ignorado)';
    case 'FORA_DO_ESCOPO':
      return 'Fora do Escopo';
    default:
      return type;
  }
}

export function getLicenseStatusLabel(status: string): string {
  switch (status) {
    case 'DISPONIVEL':
      return 'LICENÇA DISPONÍVEL';
    case 'LIMITE_ATINGIDO':
      return 'LIMITE ATINGIDO';
    case 'EXCEDENTE':
      return 'LICENÇA MÁXIMA ATINGIDA (EXCEDENTE)';
    case 'SEM_LICENCA':
      return 'SEM LICENÇA CADASTRADA';
    case 'EXPIRADA':
      return 'LICENÇA EXPIRADA';
    default:
      return status;
  }
}

/**
 * Export license management summaries to CSV
 */
export function exportLicensesToCsv(
  summaries: SoftwareLicenseSummary[],
  filename = 'relatorio_gestao_licencas.csv'
) {
  const headers = [
    'Software',
    'Fabricante',
    'Categoria',
    'Licenças Adquiridas',
    'Em Uso',
    'Disponíveis',
    'Instalações OCS',
    'Excedente',
    'Status da Licença',
    'Computadores Licenciados',
    'Computadores Sem Licença / Excedentes',
  ];

  const rows = summaries.map((s) => {
    const licensedComps = s.detectedComputers
      .filter((c) => c.isLicensed)
      .map((c) => c.computerName)
      .join(', ');
    const unLicensedComps = s.detectedComputers
      .filter((c) => !c.isLicensed)
      .map((c) => c.computerName)
      .join(', ');

    return [
      `"${(s.softwareName || '').replace(/"/g, '""')}"`,
      `"${(s.vendor || '').replace(/"/g, '""')}"`,
      `"${(s.category || '').replace(/"/g, '""')}"`,
      s.totalAcquired,
      s.totalInUse,
      s.totalAvailable,
      s.totalDetected,
      s.excess,
      `"${getLicenseStatusLabel(s.status).replace(/"/g, '""')}"`,
      `"${licensedComps.replace(/"/g, '""')}"`,
      `"${unLicensedComps.replace(/"/g, '""')}"`,
    ];
  });

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export license management data to Excel with multiple sheets (Resumo, Licenças Cadastradas, Excedentes, Computadores)
 */
export function exportLicensesToExcel(
  summaries: SoftwareLicenseSummary[],
  licenses: SoftwareLicense[],
  filename = 'gestao_licencas_corporativas.xlsx'
) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Resumo Geral
  const summaryData = summaries.map((s) => ({
    Software: s.softwareName,
    Fabricante: s.vendor,
    Categoria: s.category,
    'Licenças Adquiridas': s.totalAcquired,
    'Em Uso': s.totalInUse,
    Disponíveis: s.totalAvailable,
    'Instalações OCS': s.totalDetected,
    Excedente: s.excess,
    'Status da Licença': getLicenseStatusLabel(s.status),
    'Comprovação Fiscal': s.documentStatus === 'OK' ? 'Completa' : s.documentStatus === 'PENDENTE' ? 'Pendente' : 'Sem Documentação',
    'Total de Contratos': s.licenses.length,
    'Computadores Licenciados': s.assignedComputers.join(', '),
  }));
  const wsSummary = XLSX.utils.json_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Resumo Geral');

  // Sheet 2: Licenças Cadastradas (Contratos / NFs)
  const licenseRows = licenses.map((l) => ({
    Código: l.licenseCode,
    Software: l.softwareName,
    Fabricante: l.vendor,
    'Tipo de Controle': l.licenseType === 'QUANTITY' ? 'Por Quantidade (Volume)' : 'Chaves Individuais',
    'Total de Licenças (Seats)': l.totalSeats,
    'Nota Fiscal': l.invoiceNumber || '-',
    'Série NF': l.invoiceSeries || '-',
    Fornecedor: l.supplier || '-',
    'Pedido de Compra': l.purchaseOrder || '-',
    'Valor (R$)': l.cost ? Number(l.cost).toFixed(2) : '-',
    'Contrato': l.contractNumber || '-',
    'Data de Aquisição': l.acquisitionDate,
    'Data de Validade': l.expirationDate || 'Vitalícia / Indeterminada',
    'Status Documental': l.documentStatus === 'OK' ? 'Docs OK' : l.documentStatus === 'PENDENTE' ? 'Pendente' : 'Sem Comprovação',
    'Qtd Documentos Anexados': (l.documents || []).length,
    Status: l.status === 'ACTIVE' ? 'Ativa' : l.status === 'EXPIRED' ? 'Expirada' : 'Inativa',
    Departamento: l.department || '-',
    'Computadores Vinculados': (l.assignedComputers || []).join(', '),
    Observações: l.notes || '',
  }));
  const wsLicenses = XLSX.utils.json_to_sheet(licenseRows);
  XLSX.utils.book_append_sheet(wb, wsLicenses, 'Licenças Cadastradas');

  // Sheet 3: Softwares Excedentes / Sem Licença
  const problemSummaries = summaries.filter(
    (s) => s.status === 'EXCEDENTE' || s.status === 'SEM_LICENCA' || s.status === 'EXPIRADA'
  );
  const problemRows = problemSummaries.map((s) => ({
    Software: s.softwareName,
    Fabricante: s.vendor,
    'Instalações OCS': s.totalDetected,
    'Licenças Adquiridas': s.totalAcquired,
    Excedente: s.excess,
    Status: getLicenseStatusLabel(s.status),
    'Computadores Não Licenciados': s.detectedComputers
      .filter((c) => !c.isLicensed)
      .map((c) => c.computerName)
      .join(', '),
  }));
  const wsProblems = XLSX.utils.json_to_sheet(problemRows);
  XLSX.utils.book_append_sheet(wb, wsProblems, 'Softwares com Pendência');

  // Sheet 4: Mapeamento Detalhado por Computador
  const computerRows: any[] = [];
  for (const s of summaries) {
    for (const dc of s.detectedComputers) {
      computerRows.push({
        Computador: dc.computerName,
        Software: s.softwareName,
        Versão: dc.version || '-',
        'Está Licenciado?': dc.isLicensed ? 'SIM' : 'NÃO',
        'Licença Vinculada': dc.assignedLicenseCode || '-',
        'Plaqueta / Patrimônio': dc.assetTag || '-',
        Localização: dc.location || '-',
        'Usuário Responsável': dc.responsibleUser || '-',
        'Vínculo Manual': dc.manualBind ? 'SIM' : 'NÃO',
        'Data do Vínculo': dc.assignedAt || '-',
      });
    }
  }
  const wsComputers = XLSX.utils.json_to_sheet(computerRows);
  XLSX.utils.book_append_sheet(wb, wsComputers, 'Computadores x Licenças');

  // Generate and download
  XLSX.writeFile(wb, filename);
}

/**
 * Export Executive Dashboard Summary Report to Excel
 */
export function exportDashboardToExcel(
  dashboardData: {
    kpis: {
      monitoredComputers: number;
      totalFoundSoftware: number;
      uniqueSoftwareCount: number;
      verificarLicencaCount: number;
      excessLicensesCount: number;
      pendingDocsCount: number;
      complianceRate: number;
    };
    attentionSoftwares: Array<{
      softwareName: string;
      vendor: string;
      totalDetected: number;
      totalAcquired: number;
      totalInUse: number;
      totalAvailable: number;
      excess: number;
      status: string;
    }>;
    nearingLimitLicenses: Array<{
      softwareName: string;
      totalAcquired: number;
      totalInUse: number;
      totalAvailable: number;
      utilizationPct: number;
      status: string;
    }>;
    expiringLicenses: Array<{
      softwareName: string;
      expirationDate: string;
      daysRemaining: number;
      totalSeats: number;
      status: string;
    }>;
    computerRisks: Array<{
      computerName: string;
      assetTag?: string;
      location?: string;
      responsibleUser?: string;
      totalSoftware: number;
      pendencias: number;
      riskStatus: string;
    }>;
    locationRisks: Array<{
      location: string;
      pendencias: number;
    }>;
  },
  filename = 'relatorio_executivo_dashboard_sam.xlsx'
) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: KPIs Executivos & Conformidade
  const kpiRows = [
    { Indicador: 'Computadores Monitorados (OCS)', Valor: dashboardData.kpis.monitoredComputers },
    { Indicador: 'Total de Instalações Rastreadas', Valor: dashboardData.kpis.totalFoundSoftware },
    { Indicador: 'Títulos Únicos de Software', Valor: dashboardData.kpis.uniqueSoftwareCount },
    { Indicador: 'Instalações para Verificar Licença', Valor: dashboardData.kpis.verificarLicencaCount },
    { Indicador: 'Instalações Excedentes', Valor: dashboardData.kpis.excessLicensesCount },
    { Indicador: 'Licenças com Documentação Pendente', Valor: dashboardData.kpis.pendingDocsCount },
    { Indicador: 'Índice de Conformidade de Licenciamento', Valor: `${dashboardData.kpis.complianceRate.toFixed(1)}%` },
    { Indicador: 'Data de Emissão do Relatório', Valor: new Date().toLocaleString('pt-BR') },
  ];
  const wsKpi = XLSX.utils.json_to_sheet(kpiRows);
  XLSX.utils.book_append_sheet(wb, wsKpi, 'Indicadores Executivos');

  // Sheet 2: Softwares que Precisam de Atenção
  const wsAttention = XLSX.utils.json_to_sheet(
    dashboardData.attentionSoftwares.map((s) => ({
      Software: s.softwareName,
      Fabricante: s.vendor,
      'Instalações OCS': s.totalDetected,
      'Licenças Adquiridas': s.totalAcquired,
      'Em Uso': s.totalInUse,
      Disponíveis: s.totalAvailable,
      Excedente: s.excess,
      Status: s.status,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsAttention, 'Softwares Críticos');

  // Sheet 3: Licenças Próximas do Limite
  const wsLimits = XLSX.utils.json_to_sheet(
    dashboardData.nearingLimitLicenses.map((l) => ({
      Software: l.softwareName,
      'Licenças Adquiridas': l.totalAcquired,
      'Em Uso': l.totalInUse,
      Disponíveis: l.totalAvailable,
      'Utilização (%)': `${l.utilizationPct}%`,
      Status: l.status,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsLimits, 'Próximas do Limite');

  // Sheet 4: Licenças Próximas do Vencimento
  if (dashboardData.expiringLicenses.length > 0) {
    const wsExpiring = XLSX.utils.json_to_sheet(
      dashboardData.expiringLicenses.map((e) => ({
        Software: e.softwareName,
        'Data de Vencimento': e.expirationDate,
        'Dias Restantes': e.daysRemaining,
        'Licenças (Seats)': e.totalSeats,
        Status: e.status,
      }))
    );
    XLSX.utils.book_append_sheet(wb, wsExpiring, 'Próximas do Vencimento');
  }

  // Sheet 5: Computadores com Maior Risco
  const wsComputers = XLSX.utils.json_to_sheet(
    dashboardData.computerRisks.map((c) => ({
      Computador: c.computerName,
      'Plaqueta / Patrimônio': c.assetTag || '-',
      Localização: c.location || 'Geral',
      'Usuário / Responsável': c.responsibleUser || '-',
      'Softwares Instalados': c.totalSoftware,
      'Pendências de Licença': c.pendencias,
      'Nível de Risco': c.riskStatus,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsComputers, 'Risco por Computador');

  // Sheet 6: Pendências por Localização
  const wsLocations = XLSX.utils.json_to_sheet(
    dashboardData.locationRisks.map((loc) => ({
      Localização: loc.location,
      'Quantidade de Pendências': loc.pendencias,
    }))
  );
  XLSX.utils.book_append_sheet(wb, wsLocations, 'Risco por Setor');

  // Download
  XLSX.writeFile(wb, filename);
}

/**
 * Export audit items to standard CSV
 */
export function exportToCsv(items: SoftwareItem[], filename = 'auditoria_softwares.csv') {
  const headers = [
    'Software Encontrado',
    'Software Normalizado',
    'Fabricante',
    'Versão',
    'Edição',
    'Arquitetura',
    'Tipo de Software',
    'Categoria',
    'Classificação SAM',
    'Origem da Classificação',
    'Status de Reconhecimento',
    'Confiança',
    'Motivo da Classificação',
    'Notas TI / Contrato',
    'Ação Recomendada',
    'Observação SAM',
    'Computador',
  ];

  const rows = items.map((i) => [
    `"${(i.rawName || '').replace(/"/g, '""')}"`,
    `"${(i.normalizedName || '').replace(/"/g, '""')}"`,
    `"${(i.vendor || '').replace(/"/g, '""')}"`,
    `"${(i.version || '').replace(/"/g, '""')}"`,
    `"${(i.edition || '').replace(/"/g, '""')}"`,
    `"${(i.architecture || '').replace(/"/g, '""')}"`,
    `"${(i.softwareType || 'Aplicativo').replace(/"/g, '""')}"`,
    `"${(i.category || '').replace(/"/g, '""')}"`,
    `"${getClassificationLabel(i.classification).replace(/"/g, '""')}"`,
    `"${i.origin === 'MANUAL' ? 'Manual (Salvo na Base)' : 'Automática'}"`,
    `"${(i.recognitionStatus || '').replace(/"/g, '""')}"`,
    `"${(i.confidence || 'ALTA').replace(/"/g, '""')}"`,
    `"${(i.reason || '').replace(/"/g, '""')}"`,
    `"${(i.licenseNotes || '').replace(/"/g, '""')}"`,
    `"${(i.suggestedAction || '').replace(/"/g, '""')}"`,
    `"${(i.observation || '').replace(/"/g, '""')}"`,
    `"${(i.computerNames?.join(', ') || i.rawComputer || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export grouped software items to CSV
 */
export function exportGroupedToCsv(
  items: GroupedSoftwareItem[],
  filename = 'auditoria_softwares_agrupados.csv'
) {
  const headers = [
    'Software Normalizado',
    'Fabricante',
    'Tipo de Software',
    'Categoria',
    'Classificação SAM',
    'Total de Instalações',
    'Versões Encontradas',
    'Origem da Classificação',
    'Confiança',
    'Motivo da Classificação',
    'Notas TI / Contrato',
    'Ação Recomendada',
    'Observação SAM',
    'Computadores',
  ];

  const rows = items.map((i) => [
    `"${(i.normalizedName || '').replace(/"/g, '""')}"`,
    `"${(i.vendor || '').replace(/"/g, '""')}"`,
    `"${(i.softwareType || 'Aplicativo').replace(/"/g, '""')}"`,
    `"${(i.category || '').replace(/"/g, '""')}"`,
    `"${getClassificationLabel(i.classification).replace(/"/g, '""')}"`,
    i.totalInstallations,
    `"${(i.distinctVersions || []).join(', ').replace(/"/g, '""')}"`,
    `"${i.origin === 'MANUAL' ? 'Manual (Salvo na Base)' : 'Automática'}"`,
    `"${(i.confidence || 'ALTA').replace(/"/g, '""')}"`,
    `"${(i.reason || '').replace(/"/g, '""')}"`,
    `"${(i.licenseNotes || '').replace(/"/g, '""')}"`,
    `"${(i.suggestedAction || '').replace(/"/g, '""')}"`,
    `"${(i.observation || '').replace(/"/g, '""')}"`,
    `"${(i.rawComputers || []).join(', ').replace(/"/g, '""')}"`,
  ]);

  const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export audit items to Excel with multiple sheets
 */
export function exportToExcel(
  items: SoftwareItem[],
  grouped: GroupedSoftwareItem[],
  filename = 'auditoria_softwares_ocs.xlsx'
) {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Resumo Agrupado
  const groupedData = grouped.map((g) => ({
    Software: g.normalizedName,
    Fabricante: g.vendor,
    Tipo: g.softwareType || 'Aplicativo',
    Categoria: g.category,
    Classificação: getClassificationLabel(g.classification),
    Instalações: g.totalInstallations,
    Versões: (g.distinctVersions || []).join(', '),
    Origem: g.origin === 'MANUAL' ? 'Manual (Base)' : 'Automática',
    'Notas TI / Contrato': g.licenseNotes || '',
    Motivo: g.reason,
    'Ação Recomendada': g.suggestedAction,
    Computadores: (g.rawComputers || []).join(', '),
  }));
  const wsGrouped = XLSX.utils.json_to_sheet(groupedData);
  XLSX.utils.book_append_sheet(wb, wsGrouped, 'Softwares Agrupados');

  // Sheet 2: Verificar Licença
  const pendingItems = items.filter((i) => i.classification === 'VERIFICAR_LICENCA');
  const pendingData = pendingItems.map((i) => ({
    'Software Encontrado': i.rawName,
    'Software Normalizado': i.normalizedName,
    Fabricante: i.vendor,
    Versão: i.version,
    Categoria: i.category,
    Motivo: i.reason,
    'Notas TI / Contrato': i.licenseNotes || '',
    'Observação SAM': i.observation || '',
    Computador: i.computerNames?.join(', ') || 'N/A',
  }));
  const wsPending = XLSX.utils.json_to_sheet(pendingData);
  XLSX.utils.book_append_sheet(wb, wsPending, 'Verificar Licença');

  // Sheet 3: Licenciados pela Empresa
  const companyItems = items.filter((i) => i.classification === 'LICENCA_EMPRESA');
  const companyData = companyItems.map((i) => ({
    'Software Encontrado': i.rawName,
    'Software Normalizado': i.normalizedName,
    Fabricante: i.vendor,
    Versão: i.version,
    Classificação: getClassificationLabel(i.classification),
    'Notas TI / Contrato': i.licenseNotes || '',
    Computador: i.computerNames?.join(', ') || 'N/A',
  }));
  const wsCompany = XLSX.utils.json_to_sheet(companyData);
  XLSX.utils.book_append_sheet(wb, wsCompany, 'Licença Empresa');

  // Sheet 4: Lista Completa de Itens
  const detailedData = items.map((i) => ({
    'Software Encontrado (OCS)': i.rawName,
    'Software Normalizado': i.normalizedName,
    Fabricante: i.vendor,
    Versão: i.version,
    Categoria: i.category,
    Classificação: getClassificationLabel(i.classification),
    Origem: i.origin === 'MANUAL' ? 'Manual (Salvo na Base)' : 'Automática',
    Motivo: i.reason,
    'Notas TI / Contrato': i.licenseNotes || '',
    'Observação SAM': i.observation || '',
    Computador: i.computerNames?.join(', ') || '',
  }));
  const wsDetailed = XLSX.utils.json_to_sheet(detailedData);
  XLSX.utils.book_append_sheet(wb, wsDetailed, 'Inventário Detalhado');

  // Generate and download
  XLSX.writeFile(wb, filename);
}
