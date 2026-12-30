---
title: Schnellstart mit OTA-Updates
description: Installieren Sie die CLI, verbinden Sie Ihre React-Native-App und prüfen Sie ein signiertes Update unter iOS oder Android.
---

Verbinden Sie Ihre React-Native-App mit dem lokalen Staging. Nach einem Build aktualisieren Sie einen Text ohne Neuinstallation.

## CLI installieren [#install-cli]

Verwenden Sie **Node.js 24 und npm** im Stammverzeichnis einer sauberen App-Kopie neben der `package.json`.

```sh
npm install -g --ignore-scripts @kivri/cli@1.0.0
kivri init --dry-run
```

Nur die CLI wird global installiert. Der zweite Befehl zeigt Plattformen, App-Versionen und geplante Änderungen, ohne Dateien zu ändern. Lokales Staging läuft ohne Docker.

## App verbinden [#connect-app]

**Sie haben schon ein Projekt in der Console?** [Verbinden Sie die App mit diesem Projekt](/de/docs/cli/#connect-a-console-project) und überspringen Sie das lokale Staging. Bei einem vorhandenen OTA-Loader [planen Sie zuerst den Umstieg](/de/docs/quick-start/#move-to-signed-ota).

Stimmen Plattformen und Versionen im Plan, wenden Sie ihn an und prüfen Sie die Verbindung. In einer eigenständigen npm-App installiert die CLI das SDK lokal.

```sh
kivri init
kivri init --check
```

Warten Sie auf `Local Staging is ready`. Die CLI richtet den nativen Loader ein und erstellt `nowpush.config.json`. Console und Geräte-API verwenden verschiedene lokale Ports. **Verwenden Sie dieses Profil nur für lokale Tests.**

**Kein Plan?** Bei Yarn, pnpm, Bun oder einem Workspace fügen Sie `@kivri/react-native-sdk@1.0.0` mit Ihrem Paketmanager zur App hinzu und wiederholen `kivri init --dry-run`. Die CLI erwartet eine Registrierung in `index.js` und einen Standard-Host in Swift oder Kotlin. Bei einem eigenen Einstiegspunkt [richten Sie das SDK manuell ein](/de/docs/sdk/).

## Release-Build erstellen [#build-release]

Wählen Sie eine Plattform und folgen Sie der Ausgabe von `init`.

- **iOS-Simulator** — führen Sie auf einem Mac mit Xcode für CocoaPods `(cd ios && pod install)` oder für SwiftPM `npx --no-install react-native spm update` aus. Verwenden Sie nur den angezeigten Befehl.
- **Android-Emulator** — starten Sie den Emulator und führen Sie den angezeigten Befehl `adb reverse` aus. Er verwendet den Port der Geräte-API, der sich vom Console-Port unterscheidet.

Erstellen und installieren Sie mit Ihren üblichen Werkzeugen einen **Release-Build**. Öffnen Sie die App ohne Metro und merken Sie sich den ursprünglichen Text. In Debug-Builds ist OTA deaktiviert.

## Änderung senden [#send-update]

Ändern Sie in JavaScript einen sichtbaren Text, etwa in `Hello from Staging`. Lassen Sie den installierten Build auf dem Gerät. Prüfen Sie vor dem Senden das Ziel.

```sh
kivri deploy --plan
```

Kontrollieren Sie Plattform, App-Version und `Staging`. Der Plan löst weder Build noch Signatur oder Upload aus. In der [Release-Vorschau](/de/docs/cli/#deploy-from-the-app) können Sie die Signatur vorab prüfen.

```sh
kivri deploy -i -c Staging
```

Geben Sie auf Nachfrage `ios` oder `android` ein. Bestätigen Sie mit `y`, wenn das Ziel stimmt. Die CLI erstellt und signiert ein Update. Merken Sie sich das Release-Label, meist `v1`.

## Start überprüfen [#verify-launch]

Mit dem lokalen Standardprofil schließen Sie die App vollständig und öffnen sie zum Herunterladen erneut. Prüfen Sie dann im Projektverzeichnis den Status.

```sh
kivri status
```

Lesen Sie die Zeile der gewählten Plattform. Für eine Plattform ohne Release erscheint `empty`.

- `unseen` — noch keine Meldung. Warten Sie auf den ersten Bildschirm und wiederholen Sie `kivri status`. Bleibt der Status gleich, prüfen Sie Release-Build, Netzwerk und [Portweiterleitung unter Android](/de/docs/cli/#local-build).
- `staged` — das Update ist bereit. Schließen Sie die App vollständig und öffnen Sie sie erneut.
- `confirmed` — ein Start wurde bestätigt. Prüfen Sie **Hello from Staging** auf dem Bildschirm und das Release-Label in `kivri status`.

Endet ein Teststart vor der Bestätigung, lädt die App beim nächsten Start die [letzte funktionierende Version](/de/docs/sdk/#launch-recovery). Änderungen am nativen Code erfordern einen neuen Build und eine neue Runtime.

**Test abgeschlossen?** Stoppen Sie den lokalen Server mit `kivri init --stop`. Zum Wiederherstellen der ursprünglichen Dateien [trennen Sie die Verbindung](/de/docs/cli/#disconnect-local). Schlüssel und Datenbank bleiben erhalten.

## Nach dem ersten Update [#own-server]

### Eigenen Server einrichten [#server-and-keys]

[Legen Sie Staging und Schlüssel](/de/docs/server/#server-and-keys) für jede Plattform an. Wenn Ihr Team das schon erledigt hat, [verbinden Sie eine saubere Kopie der App mit dem Console-Projekt](/de/docs/cli/#connect-a-console-project).

### Release und Rollback [#release-and-rollback]

Nach der [einmaligen Verknüpfung](/de/docs/cli/#push-a-signed-update) genügt für das nächste Update ein Befehl wie `kivri push Wallet 1.0.0`. Bei einem Fehler [pausieren Sie zuerst die Auslieferung](/de/docs/rollout/#stop-or-recover).

### Zielgruppen und Flags [#targeting-and-flags]

[Schränken Sie die Zielgruppe ein](/de/docs/rollout/#targeting-and-flags) oder [ändern Sie ein Flag](/de/docs/flags/) unabhängig vom Bundle.

### Fehler im Code finden [#incident]

Mit dem Paket-Hash und der privaten Source Map [finden Sie die betroffene Zeile über `kivri trace`](/de/docs/doctor/#incident).

### Daten vor dem Rollback prüfen [#saved-data]

[Prüfen Sie, ob der alte Code die aktuellen Daten lesen kann](/de/docs/rollout/#saved-data). Falls nicht, liefern Sie eine kompatible Korrektur aus.

## Demo ansehen [#run-the-local-demo]

[Öffnen Sie die Console-Demo](/demo/?lang=de) im Browser. Testen Sie Freigabe und Rollback mit Beispieldaten. Für ein Update auf einem Gerät [probieren Sie den Timer aus](/de/docs/sdk/#first-bundle-from-console).
