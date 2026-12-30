---
title: CLI checks and AWS KMS
description: Check the native loader, runtime and public keys before signing.
---

Run from the app root. Supply the paths to the public PEM files. `--strict` treats warnings as errors. Review custom hosts and build-time version substitutions manually.

```sh
kivri doctor
kivri doctor Wallet-iOS Staging -p ios -t 1.0.0 --runtime ios-42 \
  --public-key "$RELEASE_PUBLIC_PEM" --config-public-key "$CONFIG_PUBLIC_PEM" \
  --strict --json
```

If the version is ambiguous, compare the [built app](/docs/fingerprint/#built-version) with the profile. `doctor` does not run build scripts or the [installed loader](/docs/sdk/#installed-version).

## Validate a package locally

Place `main.jsbundle` or `index.android.bundle` and assets in `prepared`. Use the [app signing key](/docs/cli/#signing-keys) stored outside the project. Check `packageHash`, `signingKeyId` and warnings. The temporary ZIP is removed.

```sh
kivri push Wallet-iOS 1.0.0 --input ./prepared --offline --json
```

## Preview a rollout

Use [server preview](/docs/preview/) to test eligibility before upload.

## Sign with AWS KMS

Use AWS CLI v2 with `kms:GetPublicKey` and `kms:Sign` on a dedicated RSA signing key. Register and pin its public key. Set `KEY_ARN` to the full key ARN, unset `CODEPUSH_PRIVATE_KEY_PATH` and omit `-k`.

**`--allow-kms-sign` performs a real signing operation even in a dry run.** It cannot be used with `--offline`.

```sh
kivri push Wallet-iOS 1.0.0 --input ./prepared --kms-key-id "$KEY_ARN" --dry-run --allow-kms-sign
```

For an offline rollback artifact, replace `v41` with the trusted label. Signing still calls KMS.

This example assumes compatible signed formats. If declarations are missing, [check saved data](/docs/rollout/#saved-data) before adding `--data-compatible`. The operator must be able to read current history.

```sh
kivri rollback Wallet-iOS Staging --target v41 --kms-key-id "$KEY_ARN" --out rollback.jwt
```

## Match a crash report [#incident]

Use the same app profile and binary as the report. A map can contain all your source code. Archive the final map privately, outside the prepared directory, next to the trusted build record. For Hermes use the composed Metro and Hermes map for the **exact** bytecode. Record its hash when signing an ordinary bundle.

```sh
kivri deploy -p ios --input ./prepared --source-map "$PRIVATE_MAP" \
  --data-version 2 --reads-data 1..3 --rollout 5 --preview
```

This example writes storage format 2 and can read 1 through 3. Replace the numbers with formats you tested. Pass the same optional arguments to [both protected jobs](/docs/fingerprint/#reviewed-release). Only the map’s SHA-256 goes into the signed scope. The CLI accepts local v3 maps up to 128 MiB, including inline indexed sections. It does not retrieve remote sections.

In Recovery open **Match a crash report**. Compare the app, environment, platform, binary, runtime, label, sequence and full package hash with the [launch tags](/docs/sdk/#launch-context). Set `PACKAGE_HASH` to the reported hash. Use a viewer account. Select one frame command below.

```sh
kivri trace v2 -p ios --expected-hash "$PACKAGE_HASH" --source-map "$PRIVATE_MAP" --line 40 --column 7 --json
kivri trace v2 -p ios --expected-hash "$PACKAGE_HASH" --source-map "$PRIVATE_MAP" --offset 129828 --json
```

Use one-based line and column for JavaScript, or the zero-based Hermes bytecode offset for a frame in the exact bundle. A missing or mismatched map cannot identify a line. The CLI verifies the release signature against the local public keys and returns the basename and coordinates. `revision` is the current server revision. The device does not attest it.

Inspect **Release and flags** or append `--changes` to `bundle recovery`. The feed shows up to six recent events for this label, six applied settings events in the deployment and the last reported failure for this label in the selected window. This order reflects receipt times. It cannot establish cause. Check the actual change and approved fallback before disabling a flag.
