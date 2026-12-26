# Secure Toolkit: gap analysis and task list

Compared with it-tools (https://it-tools.tech) on 26 Dec 2026, from both source trees.

## Scores

| Area | Secure Toolkit | it-tools |
|---|---|---|
| Tool coverage | 8.5 (49 pages, many multi-tool) | 8 (86 small tools) |
| Security-focused features | 8.5 | 5 |
| Correctness and safety | 5 | 7.5 (judged on maturity, not audited here) |
| Finding a tool, everyday UX | 6 | 8.5 |
| Mobile | 6.5 | 8 (judgement, not run here) |
| Self-hosting, languages, community | 3 | 9 |
| **Overall** | **6.5 / 10** | **8 / 10** |

## Checked

- 153 tests in 30 files pass. Build succeeds.
- All tool pages opened at 1280px and 375px.
- Sanitizers, cron and regex logic probed with adversarial input.
- Not done: clicking through every control, testing hardware features (camera, passkey), running the desktop app or the relay, or checking every tool's output against a reference.

## Missing tools

No it-tools tool appears to be wholly absent (matched by feature and function names, not one-to-one testing). The gap is depth:

| Feature | Current state |
|---|---|
| Emoji picker | About 48 emoji |
| MAC vendor lookup | About 55 hardcoded prefixes |
| SQL formatter | Keyword list and string replacement, no parser |
| XML/HTML formatter | Collapses all whitespace first, which can change content such as `<pre>` |
| ASCII art | One block font |
| Cron | No month/day names, `7` for Sunday, or `@daily` |

## Tasks for Antigravity

Rules: do P0 first, one branch and PR per task, add a failing test before each fix, keep tool logic client-side. Do not copy code from it-tools: it is GPL-3.0 and this project states MIT.

### P0: security and wrong results

1. **HTML and SVG sanitizers are bypassable** (`html-markdown.logic.ts`, `svg-studio.logic.ts`). These pass through unchanged: `<img/src=x/onerror=alert(1)>`, `<a href=javascript:alert(1)>`, `<a href="java&#x73;cript:alert(1)">`. Replace the regex code with DOMPurify (HTML and SVG profiles), including the Markdown preview path.
   Done when: all these inputs, and the SVG equivalents, come out inert.
2. **SMTP relay is open to the network** (`script/server-relay.js`). It binds `0.0.0.0`, allows any CORS origin and has no authentication, so LAN devices and websites open in your browser can try to send mail or probe ports through it. TLS certificate checks are also off. Bind `127.0.0.1`, allow only the app's origins, require a random per-run token, check the Host header, verify certificates by default, cap bulk size.
   Done when: a request without the token or from another origin is rejected.
3. **Cron next-run times are wrong** when both day-of-month and day-of-week are set. `0 0 13 * 5` should run on the 13th OR any Friday; it currently requires both (from 26 Dec 2026 it shows 13 Aug 2027 instead of 1 Jan 2027). Also support `7`, `MON-FRI`, `JAN`, `@daily` and friends.
4. **Regex tester can freeze the tab.** Matching runs on the main thread: `^(a+)+$` on 26 `a`s plus `!` took 2.5 s, and each extra character roughly doubles it. The risk check also rates `((a+))+$` as safe. Run matching in a Web Worker with a timeout; never label a pattern "safe", say "no known risk pattern found".
5. **Vulnerable dependencies.** `npm audit`: 12 findings (1 critical, 7 high); 5 remain without dev dependencies (3 high). Run `npm audit fix`, rerun tests and build.

### P1: broken or misleading

6. Desktop SMTP silently drops CC and BCC (not sent to, or accepted by, `send_smtp_native`). Add them in `SmtpTesterTool.tsx` and `src-tauri/src/lib.rs`.
7. On GitHub Pages, network diagnostics calls `/api/...`, which does not exist there. Show "needs the desktop app or local setup" and disable the buttons.
8. SVG Studio overflows by about 880px at 375px width. Also fix the small overflow in Text Inspector and Color Converter.
9. README links to a `LICENSE` file that does not exist. Add it (owner to confirm MIT). Update the README tool list, which covers well under half the tools. Qualify "Zero External Requests" to explain the relay and SMTP features.
10. RSA generator offers 1024-bit. Remove it or label it insecure.

### P2: close the UX gap

11. Favorites and recently used tools on the home page.
12. Ctrl/Cmd+K command palette with keyboard navigation.
13. PWA with offline support.
14. Dockerfile (static nginx) and a published image.
15. Deep-linkable tabs inside multi-tool pages, and split search results per sub-tool (for example "WiFi QR", "bcrypt").
16. Upgrade the shallow tools in the table above using maintained libraries (for example `sql-formatter`).

### P3: later

17. Internationalisation.
18. Full IEEE OUI list, lazy-loaded.
19. Browser smoke tests in CI that open each route at both widths.
