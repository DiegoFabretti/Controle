import React from 'react';
import {
  BookOpen,
  X,
  Cpu,
  ShieldCheck,
  Database,
  Layers,
  AlertCircle,
  CheckCircle2,
  Building2,
} from 'lucide-react';

interface PolicyGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PolicyGuideModal: React.FC<PolicyGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div id="policy-guide-modal-overlay" className="fixed inset-0 z-50 bg-[#0b1f33]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div id="policy-guide-modal-dialog" className="bg-white rounded-lg shadow-xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-[#0b1f33] text-white flex items-center justify-between border-b border-slate-700/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-[#0072BC] flex items-center justify-center text-white">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-semibold text-base text-white">Diretrizes & Classificações de Licenciamento</h3>
              <p className="text-xs text-slate-300">
                Critérios de Auditoria SAM, Classificação Permanente e Tratamento de Softwares
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-white/10 rounded transition-colors"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm text-slate-700 leading-relaxed bg-[#f8fafc]">
          {/* Section 1: As Novas Classificações Exatas */}
          <div className="border border-slate-200 rounded-lg p-5 bg-white shadow-2xs">
            <div className="flex items-center gap-2 mb-3 text-slate-900 font-semibold text-sm">
              <ShieldCheck className="w-4 h-4 text-[#0072BC]" />
              <h4>1. Estrutura de Classificações Exatas</h4>
            </div>
            <p className="text-xs text-slate-600 mb-4">
              Cada software analisado é classificado exatamente em um dos seguintes grupos:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {/* Card 1: Verificar licença */}
              <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-md">
                <div className="flex items-center gap-1.5 font-bold text-amber-900 mb-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Verificar licença</span>
                </div>
                <p className="text-amber-800 leading-relaxed text-[11px]">
                  O software pode exigir uma licença comercial, mas ainda não foi confirmado se a empresa possui uma licença válida ou se o uso naquele departamento é gratuito/trial.
                </p>
              </div>

              {/* Card 2: Licença empresa */}
              <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-md">
                <div className="flex items-center gap-1.5 font-bold text-blue-900 mb-1.5">
                  <Building2 className="w-4 h-4 text-[#0072BC] shrink-0" />
                  <span>Licença da empresa</span>
                </div>
                <p className="text-blue-800 leading-relaxed text-[11px]">
                  A empresa adquiriu licenças desse software e as disponibiliza formalmente para seus colaboradores (ex.: AutoCAD, JetBrains, CorelDRAW licenciados).
                </p>
              </div>

              {/* Card 3: Software gratuito */}
              <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-md">
                <div className="flex items-center gap-1.5 font-bold text-emerald-900 mb-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Software gratuito</span>
                </div>
                <p className="text-emerald-800 leading-relaxed text-[11px]">
                  O software é gratuito / Open Source e pode ser utilizado livremente no ambiente corporativo sem necessidade de aquisição de licença (ex.: 7-Zip, VLC, Firefox).
                </p>
              </div>
            </div>

            {/* Microsoft Policy */}
            <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-700">
              <span className="font-bold text-slate-900 block mb-0.5">Regra Microsoft (Ignorados na auditoria de pendências):</span>
              A empresa possui licenciamento corporativo para produtos Microsoft (Windows, Office, Teams, Visual Studio). Portanto, softwares Microsoft não são considerados pendências e são ignorados na lista de alertas.
            </div>
          </div>

          {/* Section 2: Memória Permanente e Prioridade Administrativa */}
          <div className="border border-slate-200 rounded-lg p-5 bg-white shadow-2xs">
            <div className="flex items-center gap-2 mb-2 text-slate-900 font-semibold text-sm">
              <Database className="w-4 h-4 text-[#0072BC]" />
              <h4>2. Persistência, Memória e Decisão Administrativa</h4>
            </div>
            <ul className="list-disc list-inside space-y-2 text-xs text-slate-600 pl-1">
              <li>
                <strong className="text-slate-800">Prioridade Administrativa:</strong> A classificação manual salva pelo usuário é considerada uma decisão oficial da empresa e tem precedência absoluta sobre regras automáticas ou pesquisas na internet.
              </li>
              <li>
                <strong className="text-slate-800">Reconhecimento Independente de Versão:</strong> O sistema normaliza os nomes brutos do OCS para identificar o produto principal (ex: reconhece <em>AutoCAD 2022</em>, <em>AutoCAD 2024</em> e <em>AutoCAD x64</em> como o mesmo software).
              </li>
              <li>
                <strong className="text-slate-800">Auditoria e Histórico de Alterações:</strong> Sempre que uma classificação é alterada, o sistema registra a data, hora, usuário responsável e notas/justificativas da mudança.
              </li>
              <li>
                <strong className="text-slate-800">Reutilização Automática:</strong> Nas próximas importações do OCS Inventory, o sistema aplicará imediatamente a classificação gravada na base sem reclassificar como desconhecido.
              </li>
            </ul>
          </div>

          {/* Section 3: Tecnologias e IA */}
          <div className="border border-slate-200 rounded-lg p-5 bg-white shadow-2xs">
            <div className="flex items-center gap-2 mb-2 text-slate-900 font-semibold text-sm">
              <Cpu className="w-4 h-4 text-[#0072BC]" />
              <h4>3. Arquitetura do Sistema e Suporte de IA com Gemini</h4>
            </div>
            <p className="text-xs text-slate-600 mb-2">
              O sistema opera em modelo full-stack com banco persistente em arquivo e sincronização instantânea na interface:
            </p>
            <ul className="list-disc list-inside space-y-1.5 text-xs text-slate-600 pl-1">
              <li>
                <strong className="text-slate-800">Base de Dados Persistente:</strong> Armazenamento seguro de regras e decisões manuais via API REST.
              </li>
              <li>
                <strong className="text-slate-800">Pesquisa com Gemini IA:</strong> Para novos softwares desconhecidos, o modelo Gemini 3.7 Flash consulta termos oficiais e EULA de fabricantes para sugerir a classificação correta.
              </li>
              <li>
                <strong className="text-slate-800">Relatórios Executivos:</strong> Exportação nativa em planilhas Excel (.xlsx) e CSV formatado.
              </li>
            </ul>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#0072BC] hover:bg-[#005a96] text-white text-xs font-semibold rounded transition-colors"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
