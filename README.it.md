# emergent-export

Esporta tutto quello che l'agente ha fatto in un progetto [Emergent](https://emergent.sh) e ricostruisci i file del progetto.

Emergent mostra il lavoro dell'agente come una lunga chat di comandi e creazioni di file, ma non permette di scaricarla, e la chat tronca i comandi e i file lunghi. Questo repository ha due piccoli strumenti:

| File | Cosa fa |
| --- | --- |
| [`export-emergent.js`](export-emergent.js) | Lo esegui nella console del browser sulla chat del progetto. Scorre tutta la cronologia e scarica ogni azione con gli argomenti **completi** (usando il tasto copia di Emergent), in un unico file di testo. |
| [`rebuild_project.py`](rebuild_project.py) | Legge quel file e riscrive i file del progetto sul tuo disco: i file creati dall'agente, con le modifiche successive applicate. |

> Strumento non ufficiale, non affiliato a Emergent. Legge solo ciò che è già mostrato sul tuo schermo, per i tuoi progetti. Controlla i termini d'uso di Emergent.

*English: [README.md](README.md)*

## 1. Esporta la chat

1. Apri la chat del progetto su `app.emergent.sh` e tieni la scheda in primo piano.
2. Premi `F12` e apri la **Console**. Se il browser lo chiede, scrivi `allow pasting` e premi Invio.
3. Incolla il contenuto di [`export-emergent.js`](export-emergent.js) e premi Invio.
4. Non toccare la pagina finché la console non scrive `Done: …`. Una chat lunga richiede qualche minuto.
5. Scarichi `emergent-completo.txt`. Controlla la riga di riepilogo: `with text` deve essere vicino al numero di messaggi.

## 2. Ricostruisci i file

```bash
python rebuild_project.py emergent-completo.txt progetto/
```

Rilancia le azioni in ordine: `create_file` scrive i file, `search_replace` li modifica, e i comandi bash del tipo `cat > /app/… <<'EOF'` ricreano quei file. Serve Python 3.8+, nessuna dipendenza.

A fine esecuzione stampa:
- gli **avvisi**, per esempio una modifica a un file del template iniziale di Emergent (il testo originale non è nell'export, quindi non si può applicare);
- i **comandi bash da controllare a mano** (`sed -i`, `mv`, `git`, installazioni…): possono aver cambiato file in modi che lo script non sa rifare.

Il risultato è il codice scritto dall'agente, non un'app pronta da avviare: i file del template della piattaforma che l'agente non ha mai creato non sono inclusi.

## ⚠️ Privacy

Un export contiene tutto quello che l'agente ha stampato in chat, comprese eventuali **chiavi API, token e password** (per esempio quando legge le variabili d'ambiente). Non pubblicare né condividere l'export senza averlo prima controllato. Il `.gitignore` di questo repository esclude già `emergent-*.txt` e le cartelle di output. Se un segreto è finito in un posto pubblico, rigeneralo.

## Se smette di funzionare

Lo script dipende dalla struttura attuale della pagina di Emergent. Se la cambiano, questi sono i selettori da controllare (DevTools → Ispeziona):

- contenitore del messaggio: `[data-testid^="agent-message-"]` (con `data-function-name` per il nome dello strumento)
- tasto copia: `[data-testid="message-copy-button"]`
- lo script intercetta `navigator.clipboard.writeText` per catturare ciò che il tasto copia, quindi non servono permessi sugli appunti

Sintomi comuni: molti `copy failed` → Emergent copia in un altro modo (intercetta `document.execCommand('copy')`); `no copy button` per tutto → è cambiato il test id; risultato molto corto → la chat è virtualizzata, riduci il passo di scorrimento (`0.6`) a `0.3`.

Issue e pull request sono benvenute.

## Licenza

MIT, vedi [LICENSE](LICENSE).
