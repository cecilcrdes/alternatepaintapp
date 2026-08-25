# Gerar um APK de teste do Traço Studio

O app já é um **PWA completo** (manifest + service worker offline + ícones maskable).
Isso significa duas coisas:

1. **Instalação direta**: qualquer Android (Chrome) ou iOS (Safari) pode instalar pela
   própria barra do app (botão **Instalar**) ou pelo menu do navegador.
2. **APK real**: o pacote Android é gerado a partir da URL publicada, sem mudar uma
   linha de código — é o mesmo mecanismo (Trusted Web Activity) usado por apps na Play Store.

> Este ambiente de build não tem Android SDK/Gradle, então a compilação do `.apk`
> acontece em um dos três caminhos abaixo.

---

## Caminho 0 — publicar o build (necessário para todos)

```bash
npm run build          # gera a pasta dist/
```

Publique `dist/` em qualquer hospedagem estática com HTTPS:
Netlify Drop (arrastar e soltar), Vercel, GitHub Pages ou Cloudflare Pages.
Anote a URL final (ex.: `https://traco-studio.netlify.app`).

---

## Caminho 1 — PWABuilder (recomendado · ~2 minutos, sem instalar nada)

1. Acesse **https://www.pwabuilder.com**
2. Cole a URL publicada e clique em **Start**.
3. Vá em **Package for Stores → Android**.
4. Baixe o pacote: ele contém o **`app-release-signed.apk`** (pronto para instalar
   no celular — ative "instalar apps de fontes desconhecidas") e o `.aab` para a Play Store.
5. O PWABuilder gera os ícones PNG/maskable automaticamente a partir do manifest.

Para distribuir só para testadores, envie o `.apk` por drive/nuvem ou use o
**Firebase App Distribution**.

---

## Caminho 2 — Bubblewrap (CLI oficial do Google, gera o mesmo TWA localmente)

Requisitos: Node 14+, JDK 17 e Android SDK (ou use `--jdk`/`--androidSdk` apontando
para installs existentes).

```bash
npm install -g @bubblewrap/cli
bubblewrap init --manifest https://SUA-URL/manifest.webmanifest
# responda as perguntas (cor do tema #131211, nome Traço etc.)
bubblewrap build
# → app-release-signed.apk na pasta do projeto
```

`bubblewrap install` já instala direto num celular conectado via ADB.

---

## Caminho 3 — Capacitor (projeto Android nativo completo, para evoluir o app)

```bash
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init "Traço Studio" com.traco.studio --web-dir=dist
npm run build
npx cap add android
npx cap sync
npx cap open android     # abre no Android Studio → Build > Build APK(s)
```

---

## Testar no celular agora, sem APK

- **Android**: abra a URL no Chrome → o banner/botão **Instalar** aparece na barra
  superior do app → o ícone vai para a tela inicial, tela cheia e offline.
- **iOS**: Safari → **Compartilhar** → **Adicionar à Tela de Início**.

## Checklist do manifest já implementado

- [x] `name` / `short_name` / `description` em pt-BR
- [x] `start_url` + `scope` na raiz
- [x] `display: standalone`, `background_color` e `theme_color` (#131211)
- [x] Ícones SVG `any` + variante `maskable`
- [x] Service worker com cache offline (stale-while-revalidate)
- [x] Botão de instalação in-app (`beforeinstallprompt`)
