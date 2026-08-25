import type { ReactNode } from 'react';
import type { Prefs, PressureMode } from '../lib/types';
import { PRESSURE_MODES } from '../lib/types';
import { Slider } from './OptionsBar';
import { IDownload, IDroplet, ISliders, IUndo } from './Icon';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <h3 className="mb-1.5 flex items-center gap-2 font-display text-[10px] font-bold uppercase tracking-[0.18em] text-ember-400">
        {title}
        <span className="h-px flex-1 bg-ink-800" />
      </h3>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-ink-800/70 py-1.5 last:border-0">
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-ink-200">{label}</div>
        {hint && <div className="mt-0.5 text-[9.5px] leading-snug text-ink-500">{hint}</div>}
      </div>
      <div className="flex shrink-0 items-center">{children}</div>
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange(v: boolean): void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-[19px] w-[34px] rounded-full border transition-colors duration-200 active:scale-95 ${
        checked ? 'border-aqua-500 bg-aqua-500/80' : 'border-ink-500 bg-ink-700'
      }`}
    >
      <span
        className={`absolute top-[2px] h-[13px] w-[13px] rounded-full bg-ink-50 shadow transition-all duration-200 ${
          checked ? 'left-[17px]' : 'left-[3px]'
        }`}
      />
    </button>
  );
}

function Segmented<T extends string>({
  options, value, onChange,
}: {
  options: { id: T; label: string; hint?: string }[];
  value: T;
  onChange(v: T): void;
}) {
  return (
    <div className="flex items-center rounded-md border border-ink-600 bg-ink-800 p-0.5">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          title={o.hint}
          onClick={() => onChange(o.id)}
          className={`rounded px-2 py-1 text-[10px] font-semibold transition-all duration-150 active:scale-95 ${
            value === o.id
              ? 'bg-ink-600 text-ember-300 shadow-[inset_0_0_0_1px_rgba(239,159,46,0.4)]'
              : 'text-ink-400 hover:text-ink-200'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function SettingsPanel({
  prefs, onPatch, onReset, onClearRecent, onOpenApk,
}: {
  prefs: Prefs;
  onPatch(patch: Partial<Prefs>): void;
  onReset(): void;
  onClearRecent(): void;
  onOpenApk(): void;
}) {
  return (
    <section className="px-3 pb-4 pt-3">
      <h2 className="mb-3 flex items-center gap-2 font-display text-[10.5px] font-bold uppercase tracking-[0.2em] text-ink-400">
        <ISliders size={12} className="text-ember-400" />
        Ajustes
        <span className="h-px flex-1 bg-ink-800" />
        <span className="font-mono text-[9px] normal-case tracking-normal text-ink-500">salvos no navegador</span>
      </h2>

      <Section title="Traço & pressão">
        <div className="border-b border-ink-800/70 py-1.5">
          <Slider label="Estabilizador" value={prefs.defStab} min={0} max={20} onChange={(v) => onPatch({ defStab: v })} width="w-full" />
        </div>
        <Row label="Modo de pressão padrão" hint="Vale para novas sessões e pode ser mudado na barra da ferramenta.">
          <Segmented
            options={PRESSURE_MODES.map((m) => ({ id: m.id as PressureMode, label: m.label, hint: m.hint }))}
            value={prefs.defPressure}
            onChange={(v) => onPatch({ defPressure: v })}
          />
        </Row>
        <div className="border-b border-ink-800/70 py-1.5">
          <Slider
            label="Largura mínima"
            value={prefs.minStroke}
            min={10}
            max={100}
            unit="%"
            onChange={(v) => onPatch({ minStroke: v })}
            width="w-full"
          />
          <div className="mt-0.5 text-[9.5px] text-ink-500">Piso da espessura quando o gesto acelera (mouse ou caneta).</div>
        </div>
        <Row label="Suavizar traços do mouse" hint="Soma pontos extras ao estabilizador quando não há caneta — pintura com mouse mais firme.">
          <Toggle checked={prefs.mouseSmooth} onChange={(v) => onPatch({ mouseSmooth: v })} label="Suavizar traços do mouse" />
        </Row>
      </Section>

      <Section title="Textura">
        <div className="border-b border-ink-800/70 py-1.5">
          <Slider label="Escala" value={prefs.textureScale} min={50} max={250} unit="%" onChange={(v) => onPatch({ textureScale: v })} width="w-full" />
        </div>
        <div className="border-b border-ink-800/70 py-1.5">
          <Slider label="Intensidade" value={prefs.textureIntensity} min={0} max={100} unit="%" onChange={(v) => onPatch({ textureIntensity: v })} width="w-full" />
        </div>
        <p className="py-1 text-[9.5px] text-ink-500">Escolha o padrão ativo na aba Texturas.</p>
      </Section>

      <Section title="Tela de pintura">
        <Row label="Sombra projetada da tela">
          <Toggle checked={prefs.canvasShadow} onChange={(v) => onPatch({ canvasShadow: v })} label="Sombra da tela" />
        </Row>
        <Row label="Grade de pixels" hint="Linhas de pixel quando o zoom passa de 600%.">
          <Toggle checked={prefs.pixelGrid} onChange={(v) => onPatch({ pixelGrid: v })} label="Grade de pixels" />
        </Row>
      </Section>

      <Section title="Interface">
        <Row label="Dicas na barra de status">
          <Toggle checked={prefs.showTips} onChange={(v) => onPatch({ showTips: v })} label="Dicas na barra de status" />
        </Row>
      </Section>

      <Section title="Exportação">
        <Row label="Formato padrão">
          <Segmented
            options={[
              { id: 'png' as const, label: 'PNG', hint: 'Sem perdas, com transparência' },
              { id: 'jpeg' as const, label: 'JPG', hint: 'Arquivo menor, fundo branco' },
            ]}
            value={prefs.exportFormat}
            onChange={(v) => onPatch({ exportFormat: v })}
          />
        </Row>
        <div className={`py-1.5 transition-opacity ${prefs.exportFormat === 'jpeg' ? '' : 'pointer-events-none opacity-40'}`}>
          <Slider
            label="Qualidade JPG"
            value={prefs.jpegQuality}
            min={50}
            max={100}
            unit="%"
            onChange={(v) => onPatch({ jpegQuality: v })}
            width="w-full"
          />
        </div>
      </Section>

      <Section title="App & APK">
        <button
          type="button"
          onClick={onOpenApk}
          className="mb-2.5 flex h-9 w-full items-center justify-center gap-2 rounded-md bg-ember-500 text-[11px] font-bold text-ink-950 shadow-[0_2px_14px_rgba(239,159,46,0.3)] transition-all hover:bg-ember-400 active:scale-95"
        >
          <IDownload size={14} /> Gerar APK — passo a passo (PWABuilder)
        </button>
        {(() => {
          const ua = navigator.userAgent;
          const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
          const isAndroid = /Android/i.test(ua);
          const isStandalone =
            window.matchMedia('(display-mode: standalone)').matches ||
            (navigator as unknown as { standalone?: boolean }).standalone === true;

          if (isStandalone) {
            return (
              <div className="flex items-center gap-2.5 rounded-md border border-aqua-500/40 bg-aqua-500/10 px-3 py-2.5">
                <span className="h-2 w-2 shrink-0 rounded-full bg-aqua-400 shadow-[0_0_8px_rgba(63,181,168,0.8)]" />
                <p className="text-[10.5px] leading-snug text-aqua-200">
                  Rodando como app instalado. No Android, use o <strong>PWABuilder</strong> (guia APK.md) para
                  transformar esta URL num APK assinável.
                </p>
              </div>
            );
          }
          if (isIOS) {
            return (
              <ol className="list-decimal space-y-1 py-1 pl-4 text-[10.5px] leading-relaxed text-ink-300">
                <li>No Safari, toque em <strong className="text-ink-100">Compartilhar</strong>.</li>
                <li>Escolha <strong className="text-ink-100">Adicionar à Tela de Início</strong>.</li>
                <li>O Traço abre em tela cheia, sem a barra do navegador.</li>
              </ol>
            );
          }
          return (
            <div className="space-y-1.5 py-1">
              <ol className="list-decimal space-y-1 pl-4 text-[10.5px] leading-relaxed text-ink-300">
                <li>
                  {isAndroid
                    ? 'No Chrome, toque no menu e em '
                    : 'No Chrome/Edge, clique no ícone de instalar na barra de endereço ou em '}
                  <strong className="text-ink-100">Instalar app / Adicionar à tela inicial</strong>.
                </li>
                <li>O app roda em tela cheia e fica disponível offline.</li>
                <li>
                  Para um <strong className="text-ink-100">APK de teste</strong>, use o botão acima — ele abre o
                  passo a passo com o PWABuilder e os comandos prontos para copiar.
                </li>
              </ol>
            </div>
          );
        })()}
      </Section>

      <Section title="Dados">
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onReset}
            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md border border-ink-600 bg-ink-800 text-[10.5px] font-semibold text-ink-200 transition-all hover:border-ink-500 hover:bg-ink-750 active:scale-95"
          >
            <IUndo size={13} /> Restaurar padrões
          </button>
          <button
            type="button"
            onClick={onClearRecent}
            className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md border border-ink-600 bg-ink-800 text-[10.5px] font-semibold text-ink-200 transition-all hover:border-ink-500 hover:bg-ink-750 active:scale-95"
          >
            <IDroplet size={13} /> Limpar recentes
          </button>
        </div>
        <p className="mt-2 text-[9.5px] leading-relaxed text-ink-500">
          As preferências ficam guardadas neste navegador e voltam na próxima visita. Seus desenhos não são afetados.
        </p>
      </Section>
    </section>
  );
}
