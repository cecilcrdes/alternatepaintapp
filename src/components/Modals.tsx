import { useState } from 'react';
import type { ReactNode } from 'react';
import type { CanvasPreset } from '../lib/types';
import { PRESETS, SHORTCUTS } from '../lib/types';
import { clamp } from '../lib/color';
import { ICheck, ICopy, IDownload, IExternal, IFilePlus, IX } from './Icon';

function Shell({
  title, subtitle, onClose, children, width = 'max-w-[540px]', icon,
}: {
  title: string;
  subtitle: string;
  onClose(): void;
  children: ReactNode;
  width?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <button
        type="button"
        aria-label="Fechar"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-[2px]"
      />
      <div className={`anim-rise relative w-full ${width} rounded-xl border border-ink-600 bg-ink-850 shadow-[0_24px_80px_rgba(0,0,0,0.6)]`}>
        <header className="flex items-start gap-3 border-b border-ink-700 px-5 py-4">
          <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-lg bg-ember-500/15 text-ember-400">
            {icon ?? <IFilePlus size={16} />}
          </span>
          <div className="flex-1">
            <h1 className="font-display text-lg font-bold leading-tight text-ink-50">{title}</h1>
            <p className="mt-0.5 text-[11.5px] text-ink-400">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="grid h-8 w-8 place-items-center rounded-md text-ink-400 transition-all hover:bg-ink-750 hover:text-ink-100 active:scale-90"
          >
            <IX size={16} />
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}

export function NewFileModal({
  onClose, onCreate,
}: {
  onClose(): void;
  onCreate(o: { w: number; h: number; bg: string }): void;
}) {
  const [preset, setPreset] = useState(0);
  const [w, setW] = useState(PRESETS[0].w);
  const [h, setH] = useState(PRESETS[0].h);
  const [bg, setBg] = useState('#ffffff');

  const pick = (p: CanvasPreset, i: number) => {
    setPreset(i);
    setW(p.w);
    setH(p.h);
  };

  const submit = () => {
    onCreate({
      w: Math.round(clamp(w || 16, 16, 6000)),
      h: Math.round(clamp(h || 16, 16, 6000)),
      bg,
    });
  };

  const bgs: { id: string; label: string; chip: ReactNode }[] = [
    { id: '#ffffff', label: 'Branco', chip: <span className="h-5 w-5 rounded border border-ink-500 bg-white" /> },
    { id: 'transparent', label: 'Transparente', chip: <span className="checker h-5 w-5 rounded border border-ink-500" /> },
    { id: '#18171c', label: 'Escuro', chip: <span className="h-5 w-5 rounded border border-ink-500 bg-[#18171c]" /> },
  ];

  return (
    <Shell title="Nova tela" subtitle="Escolha um formato ou defina medidas próprias." onClose={onClose}>
      <div className="px-5 py-4">
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {PRESETS.map((p, i) => {
            const ratio = p.w / p.h;
            const boxW = ratio >= 1 ? 40 : 40 * ratio;
            const boxH = ratio >= 1 ? 40 / ratio : 40;
            const active = preset === i && w === p.w && h === p.h;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => pick(p, i)}
                className={`group flex flex-col items-center rounded-lg border px-1.5 pb-2 pt-3 transition-all active:scale-95 ${
                  active
                    ? 'border-ember-500 bg-ember-500/10 shadow-[0_0_0_1px_rgba(239,159,46,0.35)]'
                    : 'border-ink-600 bg-ink-800 hover:border-ink-500 hover:bg-ink-750'
                }`}
              >
                <span className="grid h-11 w-11 place-items-center">
                  <span
                    className={`rounded-[3px] border transition-colors ${active ? 'border-ember-400 bg-ember-400/20' : 'border-ink-400 bg-ink-700 group-hover:border-ink-300'}`}
                    style={{ width: boxW, height: boxH }}
                  />
                </span>
                <span className={`mt-1.5 text-[9.5px] font-semibold leading-tight ${active ? 'text-ember-300' : 'text-ink-300'}`}>{p.label}</span>
                <span className="font-mono text-[8px] text-ink-500">{p.w}×{p.h}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-ink-500">
            Largura (px)
            <input
              type="number" min={16} max={6000} value={w}
              onChange={(e) => { setW(Number(e.target.value)); setPreset(-1); }}
              className="h-9 w-28 rounded-md border border-ink-600 bg-ink-800 px-2.5 font-mono text-[12px] text-ink-100 focus:border-ember-500 focus:outline-none"
            />
          </label>
          <span className="pb-2.5 text-ink-500">×</span>
          <label className="flex flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-ink-500">
            Altura (px)
            <input
              type="number" min={16} max={6000} value={h}
              onChange={(e) => { setH(Number(e.target.value)); setPreset(-1); }}
              className="h-9 w-28 rounded-md border border-ink-600 bg-ink-800 px-2.5 font-mono text-[12px] text-ink-100 focus:border-ember-500 focus:outline-none"
            />
          </label>
          <div className="ml-auto flex flex-col gap-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-500">Fundo</span>
            <div className="flex gap-1.5">
              {bgs.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  title={o.label}
                  onClick={() => setBg(o.id)}
                  className={`grid h-9 w-11 place-items-center rounded-md border transition-all active:scale-95 ${
                    bg === o.id ? 'border-ember-500 bg-ember-500/10' : 'border-ink-600 bg-ink-800 hover:border-ink-500'
                  }`}
                >
                  {o.chip}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <footer className="flex items-center gap-3 border-t border-ink-700 px-5 py-3.5">
        <span className="font-mono text-[10px] text-ink-500">
          {Math.round(clamp(w || 16, 16, 6000))} × {Math.round(clamp(h || 16, 16, 6000))} px
        </span>
        <span className="flex-1" />
        <button
          type="button"
          onClick={onClose}
          className="h-9 rounded-md border border-ink-600 px-4 text-xs font-medium text-ink-300 transition-all hover:border-ink-500 hover:text-ink-100 active:scale-95"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={submit}
          className="flex h-9 items-center gap-2 rounded-md bg-ember-500 px-4 text-xs font-bold text-ink-950 shadow-[0_2px_14px_rgba(239,159,46,0.35)] transition-all hover:bg-ember-400 active:scale-95"
        >
          <ICheck size={14} /> Criar tela
        </button>
      </footer>
    </Shell>
  );
}

export function KeysModal({ onClose }: { onClose(): void }) {
  return (
    <Shell
      title="Atalhos de teclado"
      subtitle="Trabalhe sem tirar a mão do pincel."
      onClose={onClose}
      width="max-w-[560px]"
    >
      <div className="tz-scroll max-h-[62vh] overflow-y-auto px-5 py-4">
        <div className="mb-4 rounded-lg border border-aqua-500/30 bg-aqua-500/8 px-3.5 py-3">
          <h3 className="font-display text-[10.5px] font-bold uppercase tracking-[0.2em] text-aqua-300">
            Caneta, S Pen e mesas digitalizadoras
          </h3>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-300">
            A pressão real do dispositivo controla a espessura do traço automaticamente no modo
            <span className="mx-1 rounded bg-ink-700 px-1 py-px font-mono text-[9.5px] text-aqua-300">Auto</span>
            — encoste a caneta na tela (Samsung S Pen, Wacom, Huion, iPad…) e o medidor de pressão
            aparece na barra de status. Inclinando a caneta, o lápis e o bico texturizado alargam,
            como grafite de verdade. Com mouse, a pressão é simulada pela velocidade do gesto.
          </p>
        </div>
        {SHORTCUTS.map((group) => (
          <div key={group.group} className="mb-4 last:mb-0">
            <h3 className="mb-2 font-display text-[10.5px] font-bold uppercase tracking-[0.2em] text-ember-400">
              {group.group}
            </h3>
            <div className="overflow-hidden rounded-lg border border-ink-700">
              {group.items.map((item, i) => (
                <div
                  key={item.label}
                  className={`flex items-center justify-between gap-4 px-3 py-2 text-[11.5px] ${
                    i % 2 ? 'bg-ink-800/60' : 'bg-ink-800'
                  }`}
                >
                  <span className="text-ink-200">{item.label}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    {item.keys.map((k, j) => (
                      <span key={k} className="flex items-center gap-1">
                        {j > 0 && <span className="text-[9px] text-ink-500">+</span>}
                        <kbd className="tz-kbd">{k}</kbd>
                      </span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Shell>
  );
}

/* ------------------------------------------------------------------ */

const Code = ({ children }: { children: ReactNode }) => (
  <code className="rounded bg-ink-750 px-1.5 py-0.5 font-mono text-[10px] text-ember-300">{children}</code>
);

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ember-500/15 font-display text-[11px] font-bold text-ember-300 shadow-[inset_0_0_0_1px_rgba(239,159,46,0.35)]">
        {n}
      </span>
      <div className="min-w-0 flex-1 pb-4">
        <h4 className="font-display text-[12.5px] font-bold text-ink-50">{title}</h4>
        <div className="mt-1 text-[11.5px] leading-relaxed text-ink-300">{children}</div>
      </div>
    </div>
  );
}

function CopyChip({ text, label = 'Copiar' }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setOk(true);
      setTimeout(() => setOk(false), 1400);
    } catch { /* clipboard indisponível */ }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className={`flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 font-mono text-[10px] font-semibold transition-all active:scale-95 ${
        ok
          ? 'border-aqua-500/60 bg-aqua-500/15 text-aqua-300'
          : 'border-ink-600 bg-ink-750 text-ink-200 hover:border-ink-500 hover:text-ink-50'
      }`}
    >
      {ok ? <ICheck size={12} /> : <ICopy size={12} />}
      {ok ? 'Copiado' : label}
    </button>
  );
}

export function ApkModal({ onClose }: { onClose(): void }) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return (
    <Shell
      title="Gerar APK pelo PWABuilder"
      subtitle="O Traço é um PWA completo — o pacote Android é gerado a partir da URL publicada, sem mexer no código."
      onClose={onClose}
      icon={<IDownload size={16} />}
      width="max-w-[600px]"
    >
      <div className="tz-scroll max-h-[64vh] overflow-y-auto px-5 py-4">
        <Step n={1} title="Publique o build em HTTPS">
          Rode <Code>npm run build</Code> e envie o conteúdo da pasta <Code>dist/</Code> para uma hospedagem
          estática gratuita — <strong className="text-ink-100">Netlify Drop</strong> (arrastar e soltar, sem conta),
          Vercel ou GitHub Pages. Você receberá uma URL como <Code>https://traco.netlify.app</Code>.
        </Step>

        <Step n={2} title="Copie a URL do app">
          <div className="flex items-center gap-2 rounded-md border border-ink-600 bg-ink-900 px-2.5 py-1.5">
            <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-aqua-300">
              {origin || 'https://sua-url-publicada.app'}
            </span>
            <CopyChip text={origin} />
          </div>
          <p className="mt-1.5 text-[10px] text-ink-500">
            Se estiver em localhost, use a URL pública do passo 1 — o PWABuilder exige HTTPS.
          </p>
        </Step>

        <Step n={3} title="Escaneie no PWABuilder">
          Abra o site, cole a URL e clique em <strong className="text-ink-100">Start</strong>. Ele valida o
          manifest, o service worker e os ícones — o Traço já passa em tudo.
          <div className="mt-2">
            <a
              href="https://www.pwabuilder.com/"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex h-8 items-center gap-2 rounded-md bg-ember-500 px-3.5 text-[11.5px] font-bold text-ink-950 shadow-[0_2px_14px_rgba(239,159,46,0.3)] transition-all hover:bg-ember-400 active:scale-95"
            >
              Abrir pwabuilder.com <IExternal size={13} />
            </a>
          </div>
        </Step>

        <Step n={4} title="Baixe e instale o APK">
          No relatório, vá em <strong className="text-ink-100">Package for Stores → Android</strong>, confirme os
          dados (os padrões já vêm certos) e clique em <strong className="text-ink-100">Generate Package</strong>.
          O download traz o <Code>app-release-signed.apk</Code> — transfira para o celular e instale (ative
          “fontes desconhecidas”). O pacote também inclui o <Code>.aab</Code> para a Play Store.
        </Step>

        <div className="rounded-md border border-ink-700 bg-ink-900 px-3 py-2.5">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="font-display text-[10px] font-bold uppercase tracking-[0.18em] text-ink-400">
              Alternativa local · Bubblewrap
            </span>
            <CopyChip
              text={'npm i -g @bubblewrap/cli\nbubblewrap init --manifest https://SUA-URL/manifest.webmanifest\nbubblewrap build'}
              label="Copiar comandos"
            />
          </div>
          <pre className="tz-scroll overflow-x-auto font-mono text-[10.5px] leading-relaxed text-ink-300">
{`npm i -g @bubblewrap/cli
bubblewrap init --manifest https://SUA-URL/manifest.webmanifest
bubblewrap build   # → app-release-signed.apk`}
          </pre>
        </div>

        <p className="mt-3 border-t border-ink-800 pt-3 text-[10px] leading-relaxed text-ink-500">
          O APK usa Trusted Web Activity — o mesmo mecanismo de apps publicados na Play Store — e roda o app em
          tela cheia, com S Pen, camadas, texturas e modo offline. Guia completo no arquivo <Code>APK.md</Code>.
        </p>
      </div>
    </Shell>
  );
}
