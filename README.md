# emergent-export

Export everything the agent did in an [Emergent](https://emergent.sh) project, and rebuild the project's source files from it.

Emergent shows the agent's work as a long chat of commands and file creations, but gives you no way to download that log, and the chat truncates long commands and long files. This repo has two small tools:

| File | What it does |
| --- | --- |
| [`export-emergent.js`](export-emergent.js) | Run it in your browser console on the project chat. It scrolls the whole history and downloads every action with its **complete** arguments (using Emergent's own copy button), as one text file. |
| [`rebuild_project.py`](rebuild_project.py) | Reads that file and rewrites the project's files on your disk: files created by the agent, with later edits applied. |

> Unofficial tool, not affiliated with Emergent. It only reads what is already shown on your own screen, for your own projects. Check Emergent's terms of use.

*Italiano: [README.it.md](README.it.md)*

## 1. Export the chat

1. Open your project chat on `app.emergent.sh` and keep the tab in the foreground.
2. Press `F12` and open the **Console**. If the browser asks, type `allow pasting` and press Enter.
3. Paste the contents of [`export-emergent.js`](export-emergent.js) and press Enter.
4. Do not touch the page until the console prints `Done: …`. A long chat takes a few minutes.
5. You get `emergent-completo.txt`. Check the summary line: `with text` should be close to the number of messages.

Output format, one block per message:

```
===== #12 [create_file] toolu_01ABC… =====

Action: create_file({"file_text":"…","path":"/app/backend/server.py"})
Observation: Create successful: /app/backend/server.py
```

## 2. Rebuild the files

```bash
python rebuild_project.py emergent-completo.txt project/
```

It replays the actions in order: `create_file` writes files, `search_replace` edits them, and bash commands of the form `cat > /app/… <<'EOF'` recreate those files. Needs Python 3.8+, no dependencies.

At the end it prints:
- **Warnings**, for example an edit to a file that came from Emergent's starting template (its original text is not in the log, so the edit cannot be applied);
- **Bash commands to review by hand** (`sed -i`, `mv`, `git`, package installs…): they may have changed files in ways the script cannot replay.

The result is the code the agent wrote, not a ready-to-run app: files from the platform template that the agent never created are not included.

## ⚠️ Privacy

An export contains everything the agent printed in the chat, which can include **API keys, tokens and passwords** (for example when it reads environment variables). Never commit or share your export without searching it first. `.gitignore` in this repo already excludes `emergent-*.txt` and the output folders. If a secret ended up somewhere public, rotate it.

## If it stops working

The script depends on Emergent's current page structure. If they change it, these are the selectors to look at (use DevTools → Inspect):

- message container: `[data-testid^="agent-message-"]` (with `data-function-name` for the tool name)
- copy button: `[data-testid="message-copy-button"]`
- the script hooks `navigator.clipboard.writeText` to capture what the button copies, so it needs no clipboard permission

Common symptoms: `copy failed` for many messages → Emergent copies in another way (hook `document.execCommand('copy')` instead); `no copy button` for everything → the test id changed; a very short result → the chat is virtualized, lower the scroll step (`0.6`) to `0.3`.

Issues and pull requests are welcome.

## License

MIT, see [LICENSE](LICENSE).
