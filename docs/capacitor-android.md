# Android com Capacitor

O pacote Android abre a versão publicada da Central Meio Ambiente e utiliza o mesmo login, as mesmas permissões e o mesmo banco da versão web. A página publicada precisa estar disponível para o aplicativo funcionar.

## Pré-requisitos

- Node.js ou Bun
- JDK 17
- Android Studio com Android SDK instalado

## Gerar o projeto e abrir no Android Studio

```bash
bun install
bun run build
bunx cap sync android
bunx cap open android
```

No Android Studio, use **Build > Build Bundle(s) / APK(s) > Build APK(s)** para gerar um APK de teste. Para publicar na Play Store, gere um pacote AAB assinado e siga o processo de assinatura do Google Play. O site web, sozinho, não é publicado na loja; o pacote nativo é necessário.

O arquivo `capacitor.config.ts` aponta para o endereço público oficial. Depois de publicar mudanças no site, o aplicativo as recebe sem precisar gerar outro APK. Mudanças no pacote nativo exigem nova sincronização e compilação.
