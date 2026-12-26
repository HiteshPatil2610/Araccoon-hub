# Security policy

## Public repository boundary

The owner keeps this GitHub repository public. Anyone can read and clone published revisions, including automated clients. The owner asks crawlers and AI agents to refrain from collecting this material for training, mirroring or reproducing the storefront. See [LICENSE](LICENSE) and [LICENSE-ART.md](LICENSE-ART.md) for the applicable terms and earlier grants. A notice cannot prevent downloads or independent implementation.

Keep confidential features, roadmaps, artwork sources, production records and credentials outside the checkout. Use fictitious examples in tests and public documentation. Browser assets and API responses can be inspected even when source maps are disabled.

### Local safeguards

- Run `npm run check:publication` to inspect the Git index. It checks filenames and selected text patterns including private key headers, age recovery keys, GitHub tokens and Neon connection strings. It prints matching filenames only. Inspect the staged changes yourself before committing.
- This checkout has a local pre-commit hook. It invokes a snapshot of the reviewed checker at `.git/hooks/araccoon-publication.mts`. Run `git hook run pre-commit` to test it without committing. A fresh clone does not inherit the hook. After a checker update, review the changes and refresh the snapshot locally. The npm command always runs the working copy.
- `npm run build` and `npm run deploy` check public assets and browser output for internal file types, symbolic links, maps and selected credential patterns. Use `npm run check:assets` to repeat that check after a build.
- These are local checks for common mistakes. They do not examine every secret format, historical revisions, remote clones or external caches. Hooks can be bypassed. If a real credential is published, revoke or rotate it immediately, review exposure and report it privately.

## Reporting a vulnerability

Please **do not open a public issue** for security problems.

Report them privately through GitHub: open the repository's **Security** tab and
choose **Report a vulnerability**. Include the steps to reproduce, the affected
route or file, and the impact you expect.

You should get a first reply within 7 days. Once a fix is released, you are
welcome to be credited in the advisory.

## Scope

In scope: the Worker API (`worker/`), owner authentication (passwords, passkeys, sessions,
recovery codes, invites), affiliate link and redirect handling, rate limits, and
the security headers in `public/_headers`.

Out of scope: problems in your own deployment's configuration or secrets, and
vulnerabilities in third-party services (Cloudflare, Neon, Cloudinary, Upstash).
Report those to the provider.
