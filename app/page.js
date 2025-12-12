"use client";

import { useMemo, useReducer, useState } from "react";
import SheetConnector from "./components/SheetConnector";
import ColumnSelector from "./components/ColumnSelector";
import EmailEditor from "./components/EmailEditor";
import SendProgress from "./components/SendProgress";
import ResultSummary from "./components/ResultSummary";
import { isValidEmail } from "../lib/emailValidator";

const initialState = {
  headers: [],
  data: [],
  emailCol: -1,
  content: "<p>Hello,</p><p>This is a test email.</p>",
  fromName: "",
  subject: "",
  apiKey: "",
  fromDomain: "",
};

function reducer(state, action) {
  switch (action.type) {
    case "sheetLoaded":
      return {
        ...state,
        headers: action.headers,
        data: action.data,
        emailCol: action.emailCol ?? -1,
      };
    case "setEmailCol":
      return { ...state, emailCol: action.value };
    case "setContent":
      return { ...state, content: action.value };
    case "setFromName":
      return { ...state, fromName: action.value };
    case "setSubject":
      return { ...state, subject: action.value };
    case "setApiKey":
      return { ...state, apiKey: action.value };
    case "setFromDomain":
      return { ...state, fromDomain: action.value };
    case "reset":
      return initialState;
    default:
      return state;
  }
}

export default function Page() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [step, setStep] = useState(1);
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState([]);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState(null);

  const availableTemplateKeys = useMemo(() => {
    return state.headers.map((h) => String(h || "").trim());
  }, [state.headers]);

  const selectedEmails = useMemo(() => {
    if (state.emailCol < 0) return [];
    return state.data
      .map((r) => r[state.emailCol])
      .filter(Boolean)
      .map((v) => String(v).trim());
  }, [state.data, state.emailCol]);

  const invalids = useMemo(
    () => selectedEmails.filter((e) => !isValidEmail(e)),
    [selectedEmails]
  );

  function handleSheetLoaded({ headers, data, suggestedEmailColumn }) {
    dispatch({
      type: "sheetLoaded",
      headers,
      data,
      emailCol: suggestedEmailColumn,
    });
    setStep(2);
  }

  function appendLog(message, level) {
    setLogs((prev) => [...prev, { message, level }]);
  }

  async function handleSend() {
    setSummary(null);
    setRunning(true);
    setLogs([]);

    const allEmails = selectedEmails;
    const totalCandidates = allEmails.length;
    setTotal(totalCandidates);

    appendLog(`Validating ${totalCandidates} addresses...`);

    // We will call the API in batches to provide real-time UI updates.
    const batchSize = 40; // adjustable
    const delayMs = 1500; // adjustable

    const batches = [];
    for (let i = 0; i < state.data.length; i++) {
      batches.push(state.data[i]);
    }

    const validLocal = allEmails.filter(isValidEmail);
    const invalidLocal = allEmails.filter((e) => !isValidEmail(e));

    appendLog(
      `Sending to ${validLocal.length} recipients (${invalidLocal.length} invalid addresses skipped)...`
    );

    let overallResults = [];
    let sent = 0;
    let failed = 0;

    const totalValid = validLocal.length;
    setTotal(totalValid);

    // Split rows by batchSize, but keep entire row to allow template vars
    for (let i = 0; i < state.data.length; i += batchSize) {
      const rowsBatch = state.data.slice(i, i + batchSize);
      const emailsBatch = rowsBatch
        .map((r) => r[state.emailCol])
        .filter(Boolean)
        .map((v) => String(v).trim());
      const validBatch = emailsBatch.filter(isValidEmail);
      if (validBatch.length === 0) {
        continue;
      }

      appendLog(
        `Processing batch ${Math.floor(i / batchSize) + 1} (${
          validBatch.length
        } recipients)...`
      );

      try {
        const res = await fetch("/api/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            headers: state.headers,
            rows: rowsBatch,
            emailColumnIndex: state.emailCol,
            subject: state.subject,
            htmlContent: state.content,
            fromName: state.fromName || "SmartEmailSender",
            apiKey: state.apiKey,
            fromDomain: state.fromDomain,
            batchSize: 10,
            batchDelayMs: 800,
          }),
        });
        const json = await res.json();
        overallResults = overallResults.concat(json.details || []);
        sent += json.sent || 0;
        failed += json.failed || 0;
        setProgress(sent + failed);
        appendLog(`Batch done: sent ${json.sent}, failed ${json.failed}.`);
      } catch (e) {
        appendLog(`Batch error: ${e.message}`, "error");
      }

      await new Promise((r) => setTimeout(r, delayMs));
    }

    setRunning(false);
    setSummary({
      sent,
      failed,
      invalidSkipped: invalidLocal,
      details: overallResults,
    });
    setStep(4);
  }

  return (
    <div className="grid">
      {step === 1 && (
        <>
          <SheetConnector onLoaded={handleSheetLoaded} />
          {state.headers.length > 0 && (
            <ColumnSelector
              headers={state.headers}
              data={state.data}
              suggestedIndex={state.emailCol}
              onSelect={(v) => dispatch({ type: "setEmailCol", value: v })}
            />
          )}
          <div className="row">
            <button
              disabled={state.emailCol < 0}
              className="primary"
              onClick={() => setStep(2)}
            >
              Continue
            </button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <section>
            <div className="grid">
              <div>
                <div className="label">From Name</div>
                <input
                  value={state.fromName}
                  onChange={(e) =>
                    dispatch({ type: "setFromName", value: e.target.value })
                  }
                  placeholder="Your Name"
                />
              </div>
              <div>
                <div className="label">Subject</div>
                <input
                  value={state.subject}
                  onChange={(e) =>
                    dispatch({ type: "setSubject", value: e.target.value })
                  }
                  placeholder="Subject line"
                />
              </div>
              <div>
                <div className="label">Resend API Key (session only)</div>
                <input
                  value={state.apiKey}
                  onChange={(e) =>
                    dispatch({ type: "setApiKey", value: e.target.value })
                  }
                  placeholder="re_************************"
                />
              </div>
              <div>
                <div className="label">From Domain/Address</div>
                <input
                  value={state.fromDomain}
                  onChange={(e) =>
                    dispatch({ type: "setFromDomain", value: e.target.value })
                  }
                  placeholder="newsletter@yourdomain.com"
                />
              </div>
            </div>
          </section>
          <EmailEditor
            value={state.content}
            onChange={(v) => dispatch({ type: "setContent", value: v })}
          />
          <div className="row">
            <button onClick={() => setStep(1)}>Back</button>
            <button
              disabled={state.emailCol < 0 || !state.subject}
              className="primary"
              onClick={() => setStep(3)}
            >
              Review
            </button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <section>
            <div className="grid">
              <div className="label">Review</div>
              <div className="preview">
                <div>
                  <strong>From:</strong> {state.fromName || "SmartEmailSender"}
                </div>
                <div>
                  <strong>Subject:</strong> {state.subject}
                </div>
                <div>
                  <strong>Recipients:</strong> {selectedEmails.length} total,{" "}
                  {invalids.length} invalid
                </div>
                <div
                  style={{ marginTop: 8 }}
                  dangerouslySetInnerHTML={{ __html: state.content }}
                />
              </div>
            </div>
          </section>
          <SendProgress
            running={running}
            progress={progress}
            total={total}
            logs={logs}
          />
          <div className="row">
            <button onClick={() => setStep(2)}>Back</button>
            <button
              className="primary"
              disabled={running || state.emailCol < 0 || !state.subject}
              onClick={handleSend}
            >
              Send
            </button>
          </div>
        </>
      )}

      {step === 4 && (
        <>
          <ResultSummary summary={summary} />
          <div className="row">
            <button
              onClick={() => {
                dispatch({ type: "reset" });
                setLogs([]);
                setStep(1);
                setProgress(0);
                setTotal(0);
                setSummary(null);
              }}
            >
              Start Over
            </button>
          </div>
        </>
      )}

      <section>
        <div className="small">
          Template variables available:{" "}
          {availableTemplateKeys.length > 0
            ? availableTemplateKeys.map((k) => `{{${k}}}`).join(", ")
            : "none"}
        </div>
      </section>
    </div>
  );
}
