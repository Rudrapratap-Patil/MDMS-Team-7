import { useState } from "react";
import API from "../../services/http";
import { message } from "../auth/session";

interface CsvImportResult {
  preview: boolean;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  imported: number;
  confirmationRequired: boolean;
  rows: {
    row: number;
    col1: string;
    col2: string;
    col3: string;
    col4: string;
    error: string | null;
  }[];
  errors: { row: number; error: string }[];
  errorCsvBase64: string | null;
}

export default function ImportMeters({ done }: { done: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(confirm: boolean) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("file", file);
      const { data } = await API.post<CsvImportResult>(
        `/imports/meters?confirm=${confirm}`,
        body,
      );
      setResult(data);
      if (confirm && data.imported > 0) done();
    } catch (cause) {
      setError(message(cause));
    } finally {
      setBusy(false);
    }
  }

  function downloadErrors() {
    if (!result?.errorCsvBase64) return;
    const bytes = Uint8Array.from(
      atob(result.errorCsvBase64),
      (character) => character.charCodeAt(0),
    );
    const url = URL.createObjectURL(new Blob([bytes], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "meter-import-errors.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="md-panel">
      <h2>Import meters</h2>
      <p>
        CSV columns: Number, OwnerEmail, Address, InstalledOn (yyyy-MM-dd),
        TariffCategory.
      </p>
      <label>
        Choose CSV file{" "}
        <input
          disabled={busy}
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setResult(null);
            setError("");
          }}
        />
      </label>
      {file && (
        <button disabled={busy} onClick={() => submit(false)}>
          {busy ? "Validating…" : "Preview import"}
        </button>
      )}
      {result && (
        <>
          <p>
            {result.validRows} valid · {result.invalidRows} invalid ·{" "}
            {result.totalRows} total
          </p>
          <table>
            <thead>
              <tr>
                {["Row", "Number", "Owner email", "Tariff", "Installed on", "Validation"].map(
                  (heading) => <th key={heading}>{heading}</th>,
                )}
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => (
                <tr key={row.row}>
                  <td>{row.row}</td>
                  <td>{row.col1}</td>
                  <td>{row.col2}</td>
                  <td>{row.col3}</td>
                  <td>{row.col4}</td>
                  <td>{row.error || "Ready"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {result.errorCsvBase64 && (
            <button onClick={downloadErrors}>Download validation errors</button>
          )}
          {result.confirmationRequired && result.invalidRows === 0 && (
            <button disabled={busy} onClick={() => submit(true)}>
              {busy ? "Importing…" : "Confirm import"}
            </button>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
