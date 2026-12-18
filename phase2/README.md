# QuantWise 2.0 | Rehearsal only

This is a teaching example with AI-generated rules and example inference code. Do not submit this build as team-authored work.

## Run locally
Windows PowerShell in phase2 with Python 3.12. First install while connected, then start the app. The React build is included.

```powershell
python -m venv "$env:LOCALAPPDATA\QuantWiseEnv"
& "$env:LOCALAPPDATA\QuantWiseEnv\Scripts\python.exe" -m pip install -r backend/requirements.txt
& "$env:LOCALAPPDATA\QuantWiseEnv\Scripts\python.exe" backend/main.py
```

Use http://127.0.0.1:8021. Later only the last command is needed. Press Ctrl+C to stop. The localhost API runs on your computer without external AI calls. SQLite history is local, unencrypted and excluded from version control.

## Demonstration sequence
1. Ask "Is my portfolio high risk?" and select A. Show the facts and substitution, then open the backward and resolution views.
2. Ask "What about C?" and "Why?". Show why no empty clause follows for the positive claim. Expand the separate proof supporting the negative answer.
3. Ask "Is Portfolio B diversified?" to show two required facts. Compare with "Is Portfolio B high risk?" to demonstrate UNKNOWN.
4. Ask about the Sharpe ratio, open its source, then ask about portfolio beta. Test an unrelated cricket prompt. Reload and reopen the first chat.
5. The example uses 15 one-level rules. It does not implement the assignment's required student unifier. Proof.jsx displays these specific traces, including the special Portfolio C branch. The example is only a rehearsal.

## Test files
Run each file using the same Python interpreter. backend/check.py needs a running app. backend/test_imports.py uses temporary PDF, Markdown and TXT fixtures. backend/test_history.py uses port 18419 with a fresh temporary database. backend/evaluation.py records the ten stateless /ask replies to observations.json in your working folder. The chat wrapper adds conversational notes. Timings measure HTTP on localhost, excluding web rendering. See the bundled observations for the sample run.

## Components
main.py serves the app, history.py stores messages, anton.py recognizes intents and follow-ups, retrieval.py ranks passages, reasoning.py is the classroom example. frontend/src/main.jsx manages the conversation, Proof.jsx displays the trees and style.css controls the layout. The local index reloads .md, .txt and searchable .pdf files on restart. It ranks three candidates with a cosine threshold of 0.16 and word coverage of 75%. Similarity does not establish correctness.


## Response metrics and controls
Open Insights for counts, mean processing time, recent timings and the local index inventory. Server processing measures the response function with Python perf_counter. Round trip measures browser fetch through JSON parsing, including storage and excluding screen rendering. Only processing time persists. Previously saved replies have no time measurement. Cosine similarity shows text overlap, not a probability of correctness. Search filters chat titles. Copy saves a reply to the clipboard. The download button exports a local transcript.


## Sidebar and preferences
Use the panel icon beside QuantWise to collapse the history. On mobile, use the menu button or swipe right from the left edge. Dismiss the drawer by swiping left or tapping outside.

Response streaming reveals the complete local reply in small increments after it arrives. Show full answer skips the effect. Only new answers animate. The processing and round-trip times exclude playback. Streaming starts enabled unless the browser prefers reduced motion.

Dark mode, streaming, desktop sidebar state and the editable profile are saved in this browser for this local address. Click My profile to change name, role or avatar color. Profile personalization does not create separate logins or private histories.

## Rebuild the interface
The compiled interface is included. To rebuild after editing the React source, run these commands from phase2 with Node 24 and pnpm 11.

```powershell
Set-Location frontend
pnpm install --frozen-lockfile
node node_modules/vite/bin/vite.js build
```

## Portfolio rule catalog

Open New Chat and choose **Explore all 15 classroom rules**. These fictional portfolios illustrate AI-assisted classroom rules. A NO requires evidence for the opposite claim. Missing evidence returns UNKNOWN.

| Rule | Question | Required facts | Conclusion |
|---|---|---|---|
| R1 | Is Portfolio A high risk? | HighVolatility | HighRisk |
| R2 | Is Portfolio B diversified? | MultipleAssetClasses AND LowCorrelation | Diversified |
| R3 | Is Portfolio C high risk? | LowVolatility | ¬HighRisk |
| R4 | Is Portfolio A concentrated? | SingleStockAbove50Pct | Concentrated |
| R5 | Is Portfolio A leveraged? | UsesBorrowedCapital AND GrossExposureAboveNAV | Leveraged |
| R6 | Is Portfolio A exposed to currency risk? | ForeignCurrencyAssets AND NoCurrencyHedge | CurrencyExposure |
| R7 | Is Portfolio A in drawdown? | BelowPriorPeak | InDrawdown |
| R8 | Is Portfolio B internationally diversified? | DomesticHoldings AND ForeignHoldings | GeographicSpread |
| R9 | Is Portfolio B above its benchmark? | PositiveActiveReturn | Outperforming |
| R10 | Is Portfolio B due for rebalancing? | TargetWeightsSet AND OutsideToleranceBand | RebalanceReview |
| R11 | Is Portfolio B actively managed? | DiscretionarySelection AND ActiveMandate | ActiveManagement |
| R12 | Is Portfolio C income focused? | IncomeObjective AND CouponPayments | IncomeFocus |
| R13 | Is Portfolio C short duration? | DurationBelowTwoYears | ShortDuration |
| R14 | Is Portfolio C fully invested? | ZeroCashBalance AND AllCapitalAllocated | FullyInvested |
| R15 | Is Portfolio C below its benchmark? | NegativeActiveReturn | Underperforming |

Run python backend/test_rules.py from phase2 with backend dependencies installed. The offline app applies the rules at query time. The hosted demo matches questions to prepared traces generated from the same knowledge base. Rebuild these after editing the rules. With frontend dependencies installed, run the following from phase2.

    python web/export_site.py
    cd frontend
    node node_modules/vite/bin/vite.js build publicdemo --base=./

Publish the contents of publicdemo/dist for the static demo. Keep frontend/dist for the offline app.
