---
title: CLI-Prüfungen und AWS KMS
description: Prüfen Sie Loader, Laufzeit und öffentliche Schlüssel vor der Signatur.
---

Starten Sie im App-Verzeichnis mit den Pfaden der öffentlichen PEM-Dateien. `--strict` behandelt Warnungen als Fehler. Prüfen Sie eigene Hosts und beim Build eingesetzte Versionswerte manuell.

```sh
kivri doctor
kivri doctor Wallet-iOS Staging -p ios -t 1.0.0 --runtime ios-42 \
  --public-key "$RELEASE_PUBLIC_PEM" --config-public-key "$CONFIG_PUBLIC_PEM" \
  --strict --json
```

Vergleichen Sie bei unklarer Version die [gebaute App](/de/docs/fingerprint/#built-version) mit dem Profil. `doctor` führt weder Build-Skripte noch den [installierten Loader](/de/docs/sdk/#installed-version) aus.

## Paket lokal prüfen [#validate-a-package-locally]

Legen Sie `main.jsbundle` oder `index.android.bundle` und Ressourcen in `prepared` ab. Verwenden Sie den [App-Signaturschlüssel](/de/docs/cli/#signing-keys) außerhalb des Projekts. Prüfen Sie `packageHash`, `signingKeyId` und Warnungen. Das temporäre ZIP wird gelöscht.

```sh
kivri push Wallet-iOS 1.0.0 --input ./prepared --offline --json
```

## Rollout vorab prüfen [#preview-a-rollout]

Prüfen Sie die Zielgruppe vor dem Upload mit der [Servervorschau](/de/docs/preview/).

## Mit AWS KMS signieren [#sign-with-aws-kms]

Verwenden Sie AWS CLI v2 mit `kms:GetPublicKey` und `kms:Sign` für einen eigenen RSA-Signaturschlüssel. Registrieren Sie den öffentlichen Schlüssel und hinterlegen Sie ihn in der App. Setzen Sie `KEY_ARN` auf die vollständige Schlüssel-ARN. Entfernen Sie `CODEPUSH_PRIVATE_KEY_PATH` und `-k`.

**`--allow-kms-sign` löst auch im Testlauf eine echte Signatur aus.** Die Option ist mit `--offline` unvereinbar.

```sh
kivri push Wallet-iOS 1.0.0 --input ./prepared --kms-key-id "$KEY_ARN" --dry-run --allow-kms-sign
```

Ersetzen Sie für die Rollback-Datei `v41` durch das vertrauenswürdige Label. Zum Signieren ist ein KMS-Zugriff nötig.

Das Beispiel setzt kompatible signierte Formate voraus. Bei fehlenden Angaben [prüfen Sie die Daten](/de/docs/rollout/#saved-data), bevor Sie `--data-compatible` hinzufügen. Der Betreiber benötigt Leserechte für den aktuellen Verlauf.

```sh
kivri rollback Wallet-iOS Staging --target v41 --kms-key-id "$KEY_ARN" --out rollback.jwt
```

## Absturzbericht abgleichen [#incident]

Nutzen Sie das Profil und den nativen Build aus dem Bericht. Eine Source Map kann den gesamten Quellcode enthalten. Speichern Sie die endgültige Map privat außerhalb des Bundle-Verzeichnisses im Build-Archiv. Für Hermes benötigen Sie die kombinierte Map von Metro und Hermes für **genau diesen** Bytecode. Geben Sie die Map beim Signieren eines gewöhnlichen Bundles an.

```sh
kivri deploy -p ios --input ./prepared --source-map "$PRIVATE_MAP" \
  --data-version 2 --reads-data 1..3 --rollout 5 --preview
```

Das Beispiel schreibt Format 2 und liest die Formate 1 bis 3. Ersetzen Sie diese Zahlen durch getestete Werte. Übergeben Sie die gleichen Optionen in [beiden geschützten Jobs](/de/docs/fingerprint/#reviewed-release). Nur der SHA-256-Hash der Map wird mitsigniert. Die CLI unterstützt lokale v3-Maps bis 128 MiB einschließlich eingebetteter Abschnitte. Sie ruft keine externen Abschnitte ab.

Öffnen Sie im Wiederherstellungsbericht **Absturzbericht abgleichen**. Vergleichen Sie App, Umgebung, Plattform, Binärversion, Runtime, Label, Sequenz und vollständigen Paket-Hash mit den [Start-Tags](/de/docs/sdk/#launch-context). Setzen Sie `PACKAGE_HASH` auf den gemeldeten Hash. Leserechte genügen. Wählen Sie einen Befehl für den entsprechenden Stackframe.

```sh
kivri trace v2 -p ios --expected-hash "$PACKAGE_HASH" --source-map "$PRIVATE_MAP" --line 40 --column 7 --json
kivri trace v2 -p ios --expected-hash "$PACKAGE_HASH" --source-map "$PRIVATE_MAP" --offset 129828 --json
```

Zeile und Spalte beginnen bei JavaScript mit 1. Der Bytecode-Offset für Hermes beginnt bei 0 und gilt nur für dasselbe Bundle. Bei einer fehlenden oder abweichenden Map lässt sich die Zeile nicht bestimmen. Die CLI prüft die Signatur mit den lokalen öffentlichen Schlüsseln und gibt Dateiname und Position aus. `revision` ist die aktuelle Serverrevision. Das Gerät bestätigt sie nicht.

Öffnen Sie **Release und Flags** oder ergänzen Sie `bundle recovery` um `--changes`. Im Zeitraum erscheinen bis zu sechs aktuelle Ereignisse des Labels, sechs wirksame Einstellungsänderungen der Umgebung und die letzte Fehlermeldung zu diesem Label. Die Eingangsreihenfolge belegt keine Ursache. Prüfen Sie Änderung und freigegebenen Ersatzwert, bevor Sie ein Flag abschalten.
